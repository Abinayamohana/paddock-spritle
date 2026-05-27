const express = require('express');
const Project = require('../models/Project');
const Build = require('../models/Build');
const CertificateAsset = require('../models/CertificateAsset');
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
    res.json(projects);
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
    xcodeCloudWorkflowId
  } = req.body;

  if (!name || !githubRepo || !githubBranch || !bundleId || !appStoreAppId || !xcodeCloudWorkflowId) {
    return res.status(400).json({ error: 'Required fields missing: name, githubRepo, githubBranch, bundleId, appStoreAppId, xcodeCloudWorkflowId.' });
  }

  try {
    // Construct default paddock.yml config based on inputs
    const defaultYaml = `project:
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

    const project = new Project({
      userId: req.user._id,
      name,
      githubRepo,
      githubBranch,
      bundleId,
      appStoreAppId,
      xcodeCloudWorkflowId,
      yamlConfig: defaultYaml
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
    
    // Also attach counts of assets and builds
    const buildCount = await Build.countDocuments({ projectId: project._id });
    const assetCount = await CertificateAsset.countDocuments({ projectId: project._id });
    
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
