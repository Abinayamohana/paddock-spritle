const express = require('express');
const Project = require('../models/Project');
const Build = require('../models/Build');
const CertificateAsset = require('../models/CertificateAsset');
const AndroidAsset = require('../models/AndroidAsset');
const authMiddleware = require('../middlewares/authMiddleware');
const githubService = require('../services/githubService');
const encryption = require('../utils/encryption');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * GET /api/projects/github/repos
 * Retrieve write-accessible GitHub repos for active user
 */
router.get('/github/repos', async (req, res) => {
  try {
    // Decrypt access token to call GitHub API
    const accessToken = encryption.decrypt(req.user.accessTokenEncrypted, req.user.accessTokenIv).toString('utf8');
    const repos = await githubService.getUserRepos(accessToken);
    res.json(repos);
  } catch (err) {
    console.error('Failed to fetch github repos:', err);
    res.status(500).json({ error: 'Failed to retrieve GitHub repositories.' });
  }
});

/**
 * GET /api/projects/github/branches
 * Retrieve branches of selected repository
 */
router.get('/github/branches', async (req, res) => {
  const { repo } = req.query;
  if (!repo) {
    return res.status(400).json({ error: 'Repo parameter required.' });
  }

  try {
    const accessToken = encryption.decrypt(req.user.accessTokenEncrypted, req.user.accessTokenIv).toString('utf8');
    const branches = await githubService.getRepoBranches(accessToken, repo);
    res.json(branches);
  } catch (err) {
    console.error('Failed to fetch branches:', err);
    res.status(500).json({ error: 'Failed to retrieve branches for this repository.' });
  }
});

/**
 * GET /api/projects
 * List all projects belonging to the active user
 */
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find({ userId: req.user._id }).sort({ createdAt: -1 });

    // Dynamic self-healing migration for existing database records
    const migratedProjects = await Promise.all(projects.map(async (project) => {
      let changed = false;
      const isAndroid = project.platform === 'android' ||
                        project.xcodeCloudWorkflowId === 'android-workflow-id' ||
                        project.appStoreAppId === 'android-app-id' ||
                        (project.yamlConfig && (project.yamlConfig.includes('android:') || project.yamlConfig.includes('gradle_command:')));

      if (isAndroid) {
        if (project.platform !== 'android') {
          project.platform = 'android';
          changed = true;
        }
        if (project.xcodeCloudWorkflowId !== 'android-workflow-id') {
          project.xcodeCloudWorkflowId = 'android-workflow-id';
          changed = true;
        }
        if (project.appStoreAppId !== 'android-app-id') {
          project.appStoreAppId = 'android-app-id';
          changed = true;
        }
        // Self-heal YAML configuration if it contains iOS parameters
        if (!project.yamlConfig || project.yamlConfig.includes('xcode_cloud') || project.yamlConfig.includes('app_store_connect')) {
          const pName = project.name ? project.name.replace(/\s+/g, '-').toLowerCase() : 'my-app';
          project.yamlConfig = `android:
  package_name: com.${pName}
  build_type: apk             # apk or aab
  gradle_command: ./gradlew assembleRelease
  java_version: 17
  node_version: 20            # only if react native

signing:
  keystore_secret: KEYSTORE_FILE
  key_alias_secret: KEY_ALIAS
  key_password_secret: KEY_PASSWORD
  store_password_secret: STORE_PASSWORD

firebase:
  app_id: "1:123456789:android:abc123"
  service_account_secret: FIREBASE_SERVICE_ACCOUNT
  tester_groups: "qa-team, beta-testers"
  release_notes: "Latest build from Paddock"

project:
  repo: ${project.githubRepo}
  branch: ${project.githubBranch}
`;
          changed = true;
        }
      } else {
        if (project.platform !== 'ios') {
          project.platform = 'ios';
          changed = true;
        }
      }

      if (changed) {
        await project.save();
      }
      return project;
    }));

    res.json(migratedProjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/projects
 * Create a new Paddock project
 */
router.post('/', async (req, res) => {
  const {
    name,
    githubRepo,
    githubBranch,
    bundleId,
    appStoreAppId,
    xcodeCloudWorkflowId,
    platform
  } = req.body;

  const projectPlatform = platform || 'ios';

  if (!name || !githubRepo || !githubBranch || !bundleId || !appStoreAppId || !xcodeCloudWorkflowId) {
    return res.status(400).json({ error: 'Required fields missing: name, githubRepo, githubBranch, bundleId, appStoreAppId, xcodeCloudWorkflowId.' });
  }

  try {
    // Check if the repository, branch, and platform workspace is already connected for this user
    const existingProject = await Project.findOne({
      userId: req.user._id,
      githubRepo,
      githubBranch,
      platform: projectPlatform
    });

    if (existingProject) {
      return res.status(400).json({ error: `The repository ${githubRepo} (${githubBranch} branch) is already connected to Paddock for ${projectPlatform.toUpperCase()}.` });
    }

    // Construct default paddock.yml config based on platform if not provided in body
    let finalYaml = req.body.yamlConfig;
    if (!finalYaml) {
      if (projectPlatform === 'android') {
        const pName = name ? name.replace(/\s+/g, '-').toLowerCase() : 'my-app';
        finalYaml = `android:
  package_name: com.${pName}
  build_type: apk             # apk or aab
  gradle_command: ./gradlew assembleRelease
  java_version: 17
  node_version: 20            # only if react native

signing:
  keystore_secret: KEYSTORE_FILE
  key_alias_secret: KEY_ALIAS
  key_password_secret: KEY_PASSWORD
  store_password_secret: STORE_PASSWORD

firebase:
  app_id: "1:123456789:android:abc123"
  service_account_secret: FIREBASE_SERVICE_ACCOUNT
  tester_groups: "qa-team, beta-testers"
  release_notes: "Latest build from Paddock"

project:
  repo: ${githubRepo}
  branch: ${githubBranch}
`;
      } else {
        finalYaml = `project:
  name: ${name.replace(/\s+/g, '-').toLowerCase()}
  repo: ${githubRepo}
  branch: ${githubBranch}

xcode_cloud:
  workflow_id: "${xcodeCloudWorkflowId}"
  app_id: "${appStoreAppId}"

app_store_connect:
  key_id: PLACEHOLDER_KEY_ID
  issuer_id: PLACEHOLDER_ISSUER_ID
  private_key_secret_name: APP_STORE_CONNECT_PRIVATE_KEY
`;
      }
    }

    const project = new Project({
      userId: req.user._id,
      name,
      githubRepo,
      githubBranch,
      bundleId,
      appStoreAppId,
      xcodeCloudWorkflowId,
      platform: projectPlatform,
      yamlConfig: finalYaml
    });

    await project.save();
    res.status(201).json(project);
  } catch (err) {
    console.error('Failed to create project:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/projects/:id
 * Retrieve a project by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

     // Dynamic self-healing migration
    let changed = false;
    const isAndroid = project.platform === 'android' ||
                      project.xcodeCloudWorkflowId === 'android-workflow-id' ||
                      project.appStoreAppId === 'android-app-id' ||
                      (project.yamlConfig && (project.yamlConfig.includes('android:') || project.yamlConfig.includes('gradle_command:')));

    if (isAndroid) {
      if (project.platform !== 'android') {
        project.platform = 'android';
        changed = true;
      }
      if (project.xcodeCloudWorkflowId !== 'android-workflow-id') {
        project.xcodeCloudWorkflowId = 'android-workflow-id';
        changed = true;
      }
      if (project.appStoreAppId !== 'android-app-id') {
        project.appStoreAppId = 'android-app-id';
        changed = true;
      }
      // Self-heal YAML configuration if it contains iOS parameters
      if (!project.yamlConfig || project.yamlConfig.includes('xcode_cloud') || project.yamlConfig.includes('app_store_connect')) {
        const pName = project.name ? project.name.replace(/\s+/g, '-').toLowerCase() : 'my-app';
        project.yamlConfig = `android:
  package_name: com.${pName}
  build_type: apk             # apk or aab
  gradle_command: ./gradlew assembleRelease
  java_version: 17
  node_version: 20            # only if react native

signing:
  keystore_secret: KEYSTORE_FILE
  key_alias_secret: KEY_ALIAS
  key_password_secret: KEY_PASSWORD
  store_password_secret: STORE_PASSWORD

firebase:
  app_id: "1:123456789:android:abc123"
  service_account_secret: FIREBASE_SERVICE_ACCOUNT
  tester_groups: "qa-team, beta-testers"
  release_notes: "Latest build from Paddock"

project:
  repo: ${project.githubRepo}
  branch: ${project.githubBranch}
`;
        changed = true;
      }
    } else {
      if (project.platform !== 'ios') {
        project.platform = 'ios';
        changed = true;
      }
    }

    if (changed) {
      await project.save();
    }

    // Also attach counts of assets and builds
    const buildCount = await Build.countDocuments({ projectId: project._id });
    const isAndroidProject = project.platform === 'android';
    const assetCount = isAndroidProject
      ? await AndroidAsset.countDocuments({ projectId: project._id })
      : await CertificateAsset.countDocuments({ projectId: project._id });

    res.json({
      ...project.toObject(),
      buildCount,
      assetCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/projects/:id
 * Update project details or paddock.yml config
 */
router.put('/:id', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const { name, githubBranch, bundleId, appStoreAppId, xcodeCloudWorkflowId, yamlConfig } = req.body;

    if (name) project.name = name;
    if (githubBranch) project.githubBranch = githubBranch;
    if (bundleId) project.bundleId = bundleId;
    if (appStoreAppId) project.appStoreAppId = appStoreAppId;
    if (xcodeCloudWorkflowId) project.xcodeCloudWorkflowId = xcodeCloudWorkflowId;
    if (yamlConfig) project.yamlConfig = yamlConfig;

    await project.save();
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/projects/:id
 * Delete project and clean up database
 */
router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // 1. Delete associated builds
    await Build.deleteMany({ projectId: project._id });

    // 2. Delete associated signing assets
    await CertificateAsset.deleteMany({ projectId: project._id });

    // 3. Delete the project itself
    await Project.deleteOne({ _id: project._id });

    res.json({ success: true, message: 'Project and all related data purged.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
