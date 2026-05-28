const express = require('express');
const Project = require('../models/Project');
const Build = require('../models/Build');
const CertificateAsset = require('../models/CertificateAsset');
const AndroidAsset = require('../models/AndroidAsset');
const authMiddleware = require('../middlewares/authMiddleware');
const xcodeCloudService = require('../services/xcodeCloudService');
const testflightService = require('../services/testflightService');
const encryption = require('../utils/encryption');
const { validateYaml } = require('../utils/yamlValidator');

const router = express.Router();

const DEMO_MODE = process.env.DEMO_MODE === 'true';

// Map of in-memory logs for active build simulations
const activeSimulations = new Map();

const XCODE_CLOUD_MOCK_LOGS = [
  "☁️ Connecting to Apple Xcode Cloud build agent...",
  "⚙️ Spinning up virtual macOS environment on Apple's Mac fleet...",
  "📦 Git Clone - Cloning github repository workspace...",
  "   [git] clone https://github.com/owner/quantum-pay-ios.git --branch main",
  "   [git] Checked out commit 9f874251a364be10db8d052b61ef0a4a82c4f691 (chore: update assets)",
  "🚀 Resolving Swift Package Manager (SPM) dependencies...",
  "   [spm] Cloning https://github.com/Alamofire/Alamofire.git (v5.9.1)",
  "   [spm] Cloning https://github.com/SDWebImage/SDWebImage.git (v5.19.1)",
  "   [spm] Cloning https://github.com/pointfreeco/swift-composable-architecture (v1.9.0)",
  "   [spm] Resolving package graph successfully. Loaded 14 frameworks.",
  "🔐 Resolving App Store Code Signing internally...",
  "   [signing] Xcode Cloud auto-signing activated.",
  "   [signing] Matching Bundle Identifier: com.example.myapp",
  "   [signing] Matching Team ID: ABCDE12345 (Paddock Developer Portal Team)",
  "   [signing] Provisioning Profile and Certificates created and linked automatically.",
  "🏗️ Executing Xcode Archive Compilation (xcodebuild archive)...",
  "   [xcodebuild] Target: Release (iphoneos SDK)",
  "   [xcodebuild] Planning build...",
  "   [xcodebuild] Compiling Swift source files (84 source files)...",
  "   [xcodebuild] Processing Asset catalogs (storyboards, xcassets)...",
  "   [xcodebuild] Copying product resources...",
  "   [xcodebuild] Signing MyApp.app bundle...",
  "   [xcodebuild] Archive Succeeded! Target compiled in 3m 42s",
  "📦 Packaging and exporting IPA distribution bundle...",
  "   [export] Processing exportOptionsPlist internally...",
  "   [export] IPA generated: MyApp.ipa (12.4 MB)",
  "🚀 Uploading build package to App Store Connect...",
  "   [upload] Transmitting IPA bundle to Apple distribution network...",
  "   [upload] Uploading payload block... 20%...",
  "   [upload] Uploading payload block... 60%...",
  "   [upload] Uploading payload block... 100%...",
  "   [upload] Upload Succeeded! TestFlight build processing has commenced.",
  "🍎 Apple TestFlight processing...",
  "   [testflight] Checking build status in beta localizations...",
  "   [testflight] Build status: PROCESSING",
  "   [testflight] Build status: VALID (Success)",
  "✅ Xcode Cloud Build generation complete! Available for testing."
];

const ANDROID_MOCK_LOGS = [
  "🤖 Spinning up virtual environment on GitHub Actions runner...",
  "📦 Git Clone - Cloning github repository workspace...",
  "   [git] clone https://github.com/owner/quantum-pay-android.git --branch main",
  "   [git] Checked out commit 9f874251a364be10db8d052b61ef0a4a82c4f691 (chore: configure Android support)",
  "☕ Setting up Java Development Kit (JDK 17) via Temurin...",
  "🟢 Setup Node.js (v20.0.0)...",
  "📦 Installing JavaScript dependencies...",
  "   [npm] npm install completed in 42s",
  "🔐 Decoding Android Release Keystore file from secrets...",
  "   [signing] Decoded keystore. Saved to android/app/paddock.keystore (2.4 KB)",
  "🏗️ Commencing gradle release compilation (./gradlew assembleRelease)...",
  "   [gradle] > Configure project :app",
  "   [gradle] > Task :app:preBuild UP-TO-DATE",
  "   [gradle] > Task :app:compileReleaseJavaWithJavac (124 source files compiled)",
  "   [gradle] > Task :app:mergeReleaseResources (storyboards, drawables, fonts)",
  "   [gradle] > Task :app:packageRelease (signing with paddock.keystore)",
  "   [gradle] > Task :app:assembleRelease SUCCEEDED in 4m 12s",
  "📦 Release APK generated: app-release.apk (18.6 MB)",
  "🔥 Uploading build package to Firebase App Distribution...",
  "   [firebase] Authenticating with Service Account credentials...",
  "   [firebase] Matching App ID: 1:123456789:android:abc123",
  "   [firebase] Release Notes: Latest build from Paddock",
  "   [firebase] Distributing to tester groups: qa-team, beta-testers",
  "   [firebase] Upload completed successfully! 14 testers notified.",
  "🚀 Notifying Paddock backend with final status...",
  "✅ GitHub Actions Android Build generation complete!"
];

// Helper to simulate Xcode Cloud progress transitions
function startXcodeCloudSimulation(buildId) {
  let logIndex = 0;
  const logsList = [];
  activeSimulations.set(buildId.toString(), logsList);

  const interval = setInterval(async () => {
    if (logIndex < XCODE_CLOUD_MOCK_LOGS.length) {
      const logLine = `[${new Date().toLocaleTimeString()}] ${XCODE_CLOUD_MOCK_LOGS[logIndex]}`;
      logsList.push(logLine);
      logIndex++;
      
      if (logIndex === 5) {
        await Build.findByIdAndUpdate(buildId, { status: 'in_progress' });
      }
    } else {
      clearInterval(interval);
      // Build succeeded on Apple's fleet
      await Build.findByIdAndUpdate(buildId, {
        status: 'success',
        finishedAt: new Date(),
        testflightLink: 'https://testflight.apple.com/join/Paddock9',
        artifactUrl: 'https://appstoreconnect.apple.com/apps/1082415/testflight/ios'
      });
      activeSimulations.delete(buildId.toString());
      console.log(`[Xcode Cloud] Simulated run completed successfully: ${buildId}`);
    }
  }, 1000);
}

// Helper to simulate Android Action progress transitions
function startAndroidBuildSimulation(buildId) {
  let logIndex = 0;
  const logsList = [];
  activeSimulations.set(buildId.toString(), logsList);

  const interval = setInterval(async () => {
    if (logIndex < ANDROID_MOCK_LOGS.length) {
      const logLine = `[${new Date().toLocaleTimeString()}] ${ANDROID_MOCK_LOGS[logIndex]}`;
      logsList.push(logLine);
      logIndex++;
      
      if (logIndex === 5) {
        await Build.findByIdAndUpdate(buildId, { status: 'in_progress' });
      }
    } else {
      clearInterval(interval);
      // Build succeeded on Github Action runner
      await Build.findByIdAndUpdate(buildId, {
        status: 'success',
        finishedAt: new Date(),
        firebaseLink: `https://appdistribution.firebase.google.com/testerapps/paddock-android/releases/mock-v${Math.floor(Math.random() * 100) + 1}`,
        artifactUrl: 'https://github.com/owner/repo-name/actions'
      });
      activeSimulations.delete(buildId.toString());
      console.log(`[Android Action] Simulated run completed successfully: ${buildId}`);
    }
  }, 1000);
}

router.use(authMiddleware);

/**
 * GET /api/builds
 * Fetch all builds across projects
 */
router.get('/builds', async (req, res) => {
  try {
    const projects = await Project.find({ userId: req.user._id });
    const projectIds = projects.map(p => p._id);
    const builds = await Build.find({ projectId: { $in: projectIds } })
      .populate('projectId', 'name githubRepo githubBranch')
      .sort({ createdAt: -1 });
    res.json(builds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/projects/:id/builds
 * Fetch builds list for project
 */
router.get('/projects/:id/builds', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const builds = await Build.find({ projectId: project._id }).sort({ createdAt: -1 });
    res.json(builds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/builds/:id
 * Retrieve specific build details
 */
router.get('/builds/:id', async (req, res) => {
  try {
    const build = await Build.findById(req.params.id)
      .populate('projectId', 'name githubRepo githubBranch xcodeCloudWorkflowId appStoreAppId');
    
    if (!build) {
      return res.status(404).json({ error: 'Build not found.' });
    }
    
    res.json(build);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/builds/:id/logs
 * Server-Sent Events (SSE) logs channel
 */
router.get('/builds/:id/logs', (req, res) => {
  const buildId = req.params.id;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  res.write(':\n\n');

  let sentIndex = 0;

  const sendLogs = async () => {
    const build = await Build.findById(buildId);
    if (!build) {
      res.write('event: error\ndata: Build not found\n\n');
      res.end();
      return;
    }

    const logs = activeSimulations.get(buildId.toString()) || [];
    
    while (sentIndex < logs.length) {
      res.write(`data: ${JSON.stringify({ text: logs[sentIndex] })}\n\n`);
      sentIndex++;
    }

    if (build.status === 'success' || build.status === 'failure' || build.status === 'cancelled') {
      if (logs.length === 0) {
        // Stream completed historical logs
        const mockLogs = build.platform === 'android' ? ANDROID_MOCK_LOGS : XCODE_CLOUD_MOCK_LOGS;
        const prefix = build.platform === 'android' ? '[GitHub Actions]' : '[Xcode Cloud]';
        mockLogs.forEach((line) => {
          res.write(`data: ${JSON.stringify({ text: `${prefix} ${line}` })}\n\n`);
        });
      }
      const enginePrefix = build.platform === 'android' ? 'GitHub Actions' : 'Xcode Cloud';
      res.write(`data: ${JSON.stringify({ text: `🏁 ${enginePrefix} run finished with status: ${build.status.toUpperCase()}` })}\n\n`);
      res.write('event: close\ndata: stream ended\n\n');
      clearInterval(logTimer);
      res.end();
    }
  };

  const logTimer = setInterval(sendLogs, 500);

  req.on('close', () => {
    clearInterval(logTimer);
    res.end();
  });
});

/**
 * POST /api/projects/:id/builds
 * Triggers a new iOS Build Run in Apple Xcode Cloud
 */
router.post('/projects/:id/builds', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // 1. Validate paddock.yml if exists
    if (project.yamlConfig) {
      const yamlValidation = validateYaml(project.yamlConfig);
      if (!yamlValidation.valid) {
        return res.status(400).json({
          error: 'YAML validation failed.',
          errors: yamlValidation.errors || [yamlValidation.error]
        });
      }
    }

    // 2. Fetch App Store Connect credentials (.p8 API private key)
    const p8KeyAsset = await CertificateAsset.findOne({ projectId: project._id, type: 'p8_key' });
    if (!p8KeyAsset) {
      return res.status(400).json({ error: 'App Store Connect API private key (.p8) missing. Please upload your key in Settings before triggering.' });
    }

    // Parse YAML settings to fetch Issuer ID and Key ID
    const yaml = require('js-yaml');
    let ascConfig = {};
    try {
      const parsedConfig = yaml.load(project.yamlConfig);
      ascConfig = parsedConfig?.app_store_connect || {};
    } catch (e) {
      // Fallback
    }

    const keyId = ascConfig.key_id || 'PLACEHOLDER_KEY_ID';
    const issuerId = ascConfig.issuer_id || 'PLACEHOLDER_ISSUER_ID';

    if (keyId === 'PLACEHOLDER_KEY_ID' || issuerId === 'PLACEHOLDER_ISSUER_ID') {
      if (!DEMO_MODE) {
        return res.status(400).json({ error: 'App Store Connect parameters missing. Please update paddock.yml with your key_id and issuer_id.' });
      }
    }

    // 3. Calculate next build number
    const lastBuild = await Build.findOne({ projectId: project._id }).sort({ buildNumber: -1 });
    const nextBuildNumber = lastBuild ? lastBuild.buildNumber + 1 : 1;

    // 4. Create new Build document
    const build = new Build({
      projectId: project._id,
      userId: req.user._id,
      status: 'queued',
      buildNumber: nextBuildNumber,
      startedAt: new Date()
    });
    await build.save();

    // Decrypt, then decode the base64 string sent by the client to restore raw PEM private key text
    const decryptedBase64 = encryption.decrypt(p8KeyAsset.encryptedValue, p8KeyAsset.iv).toString('utf8');
    const rawPrivateKey = Buffer.from(decryptedBase64, 'base64').toString('utf8');

    // 6. Trigger run on Apple or Simulator
    if (DEMO_MODE) {
      console.log(`[Xcode Cloud] Triggering simulated build run for Workflow ID: ${project.xcodeCloudWorkflowId}`);
      build.xcodeCloudBuildId = `mock-buildrun-${Math.floor(Math.random() * 100000)}`;
      await build.save();
      
      startXcodeCloudSimulation(build._id);
    } else {
      // PROD: Connect directly to App Store Connect REST API
      const token = xcodeCloudService.generateAscToken(keyId, issuerId, rawPrivateKey);
      
      // Resolve repository ID
      console.log(`[Xcode Cloud] Querying SCM Repository matching: ${project.githubRepo}`);
      const scmRepositoryId = await xcodeCloudService.getScmRepositoryId(token, project.githubRepo);
      
      // Resolve Git Branch Reference ID
      console.log(`[Xcode Cloud] Querying Branch Git Reference matching: ${project.githubBranch}`);
      const gitReferenceId = await xcodeCloudService.getGitReferenceId(token, scmRepositoryId, project.githubBranch);
      
      // Trigger CI Build Run
      console.log(`[Xcode Cloud] Triggering ciBuildRun with Workflow: ${project.xcodeCloudWorkflowId}`);
      const buildRun = await xcodeCloudService.triggerCiBuildRun(token, project.xcodeCloudWorkflowId, gitReferenceId);
      
      // Save Apple Build Run ID
      build.xcodeCloudBuildId = buildRun.id;
      await build.save();
    }

    res.status(201).json(build);
  } catch (err) {
    console.error('Trigger Xcode Cloud Build run failed:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/projects/:id/builds/android
 * Triggers a new Android Build Run in GitHub Actions
 */
router.post('/projects/:id/builds/android', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const { buildType, javaVersion, nodeVersion } = req.body;

    // 1. Fetch credentials (keystore & firebase-service-account) from AndroidAsset
    const keystoreAsset = await AndroidAsset.findOne({ projectId: project._id, type: 'keystore' });
    const firebaseAsset = await AndroidAsset.findOne({ projectId: project._id, type: 'firebase_service_account' });

    if (!keystoreAsset) {
      return res.status(400).json({ error: 'Android Keystore credentials missing. Please upload in settings.' });
    }
    if (!firebaseAsset) {
      return res.status(400).json({ error: 'Firebase Service Account JSON credentials missing. Please upload in settings.' });
    }

    // 2. Parse config parameters from YAML
    const yaml = require('js-yaml');
    let androidConfig = {};
    let firebaseConfig = {};
    try {
      const parsedConfig = yaml.load(project.yamlConfig);
      androidConfig = parsedConfig?.android || {};
      firebaseConfig = parsedConfig?.firebase || {};
    } catch (e) {}

    const buildTypeConfig = buildType || androidConfig.build_type || 'apk';

    // 3. Calculate next build number
    const lastBuild = await Build.findOne({ projectId: project._id }).sort({ buildNumber: -1 });
    const nextBuildNumber = lastBuild ? lastBuild.buildNumber + 1 : 1;

    // 4. Create Build
    const build = new Build({
      projectId: project._id,
      userId: req.user._id,
      platform: 'android',
      buildType: buildTypeConfig,
      status: 'queued',
      buildNumber: nextBuildNumber,
      startedAt: new Date()
    });
    await build.save();

    if (DEMO_MODE) {
      console.log(`[Android Action] Triggering simulated Android build run for Project ID: ${project._id}`);
      build.xcodeCloudBuildId = `mock-androidrun-${Math.floor(Math.random() * 100000)}`;
      await build.save();
      
      startAndroidBuildSimulation(build._id);
    } else {
      // Production: Inject secrets, ensure workflow, and trigger dispatch
      const secretsService = require('../services/secretsService');
      const androidBuildService = require('../services/androidBuildService');
      const decryptedToken = encryption.decrypt(req.user.accessTokenEncrypted, req.user.accessTokenIv).toString('utf8');

      // Decrypt packed keystore JSON credentials
      const decryptedKeystoreStr = encryption.decrypt(keystoreAsset.encryptedValue, keystoreAsset.iv).toString('utf8');
      const keystoreData = JSON.parse(decryptedKeystoreStr);

      // Decrypt Firebase Service Account
      const decryptedFirebaseJson = encryption.decrypt(firebaseAsset.encryptedValue, firebaseAsset.iv).toString('utf8');

      // 1. Commit paddock-android.yml
      await androidBuildService.ensureWorkflowExists(decryptedToken, project.githubRepo, project.githubBranch);

      // 2. Prepare secrets map to inject
      const secretsMap = {
        KEYSTORE_FILE: keystoreData.fileData,
        KEY_ALIAS: keystoreData.alias,
        KEY_PASSWORD: keystoreData.keyPassword,
        STORE_PASSWORD: keystoreData.storePassword,
        FIREBASE_APP_ID: firebaseConfig.app_id || 'PLACEHOLDER_FIREBASE_APP_ID',
        FIREBASE_SERVICE_ACCOUNT: decryptedFirebaseJson,
        FIREBASE_TESTER_GROUPS: firebaseConfig.tester_groups || 'qa-team',
        FIREBASE_RELEASE_NOTES: firebaseConfig.release_notes || 'Latest build from Paddock',
        JAVA_VERSION: javaVersion || androidConfig.java_version || '17',
        NODE_VERSION: nodeVersion || androidConfig.node_version || '20',
        PADDOCK_WEBHOOK_URL: `${process.env.PADDOCK_BASE_URL || 'http://localhost:4000'}/api/webhooks/github-actions`,
        PADDOCK_WEBHOOK_TOKEN: process.env.JWT_SECRET || 'PADDOCK_HMAC_SECRET'
      };

      // 3. Inject secrets to GitHub Action repo
      await secretsService.injectBuildSecrets(decryptedToken, project.githubRepo, secretsMap);

      // 4. Trigger GitHub dispatch
      await androidBuildService.triggerWorkflowDispatch(decryptedToken, project.githubRepo, project.githubBranch, build._id);
    }

    res.status(201).json(build);
  } catch (err) {
    console.error('Trigger Android build run failed:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/builds/:id/status
 * Manually force-update a build's status (e.g., fix stuck in_progress after real Xcode Cloud finished)
 */
router.patch('/:id/status', authMiddleware, async (req, res) => {
  const { status, testflightLink, artifactUrl } = req.body;
  const VALID_STATUSES = ['queued', 'in_progress', 'success', 'failure', 'cancelled'];

  if (!status || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.status(404).json({ error: 'Build not found.' });

    build.status = status;
    if (status === 'success' || status === 'failure' || status === 'cancelled') {
      build.finishedAt = build.finishedAt || new Date();
    }
    if (testflightLink) build.testflightLink = testflightLink;
    if (artifactUrl) build.artifactUrl = artifactUrl;

    await build.save();
    console.log(`[Manual Sync] Build #${build.buildNumber} status forced to: ${status.toUpperCase()}`);
    res.json({ success: true, build });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/builds/:id/sync
 * Query App Store Connect directly to sync real Xcode Cloud build status.
 * Resilient: handles missing YAML, missing p8, and gives descriptive errors.
 */
router.post('/:id/sync', authMiddleware, async (req, res) => {
  try {
    const build = await Build.findById(req.params.id).populate('projectId');
    if (!build) return res.status(404).json({ error: 'Build not found.' });

    const project = build.projectId;

    // --- Guard: need xcodeCloudBuildId ---
    if (!build.xcodeCloudBuildId) {
      return res.status(400).json({
        error: 'No Xcode Cloud Run ID stored for this build. The build may have been triggered in DEMO_MODE or the run ID was not saved correctly.'
      });
    }

    // --- Load p8 key ---
    const p8Asset = await CertificateAsset.findOne({ projectId: project._id, type: 'p8_key' });
    if (!p8Asset) {
      return res.status(400).json({
        error: 'No App Store Connect .p8 key found for this project. Upload it in Project Settings first.'
      });
    }

    // --- Extract key_id and issuer_id (YAML first, then asset metadata, then fail) ---
    let keyId = p8Asset.keyId || null;
    let issuerId = p8Asset.issuerId || null;

    if (!keyId || !issuerId) {
      try {
        const yaml = require('js-yaml');
        const config = yaml.load(project.yamlConfig) || {};
        const asc = config.app_store_connect || {};
        keyId = keyId || asc.key_id || null;
        issuerId = issuerId || asc.issuer_id || null;
      } catch (yamlErr) {
        console.warn('[Sync] YAML parse failed, will use asset metadata if available:', yamlErr.message);
      }
    }

    if (!keyId || keyId === 'PLACEHOLDER_KEY_ID') {
      return res.status(400).json({
        error: 'Missing key_id in paddock.yml (app_store_connect.key_id). Please update your YAML config.'
      });
    }
    if (!issuerId || issuerId === 'PLACEHOLDER_ISSUER_ID') {
      return res.status(400).json({
        error: 'Missing issuer_id in paddock.yml (app_store_connect.issuer_id). Please update your YAML config.'
      });
    }

    // --- Decrypt p8 key ---
    let rawP8;
    try {
      const decryptedBase64 = encryption.decrypt(p8Asset.encryptedValue, p8Asset.iv).toString('utf8');
      rawP8 = Buffer.from(decryptedBase64, 'base64').toString('utf8');
    } catch (decryptErr) {
      return res.status(500).json({ error: 'Failed to decrypt p8 key: ' + decryptErr.message });
    }

    // --- Generate ASC JWT ---
    const token = xcodeCloudService.generateAscToken(keyId, issuerId, rawP8);

    // --- Query ASC for real status ---
    const { progress, completion, paddockStatus } = await xcodeCloudService.getBuildRunStatus(token, build.xcodeCloudBuildId);

    console.log(`[Sync] Build #${build.buildNumber}: Xcode Cloud progress=${progress}, completion=${completion} → Paddock=${paddockStatus}`);

    // --- Update DB only if status changed ---
    const prevStatus = build.status;
    if (prevStatus !== paddockStatus) {
      build.status = paddockStatus;

      if (['success', 'failure', 'cancelled'].includes(paddockStatus)) {
        build.finishedAt = build.finishedAt || new Date();
        build.logsUrl = `https://appstoreconnect.apple.com/apps/${project.appStoreAppId}/xcode-cloud`;
        build.artifactUrl = `https://appstoreconnect.apple.com/apps/${project.appStoreAppId}/xcode-cloud`;

        if (paddockStatus === 'success') {
          try {
            const tfInfo = await testflightService.fetchLatestBuildInfo(keyId, issuerId, rawP8, project.bundleId);
            if (tfInfo?.testflightLink) build.testflightLink = tfInfo.testflightLink;
          } catch (tfErr) {
            console.warn('[Sync] Could not fetch TestFlight link:', tfErr.message);
            build.testflightLink = `https://appstoreconnect.apple.com/apps/${project.appStoreAppId}/testflight/ios`;
          }
        }
      }

      await build.save();
    }

    res.json({
      success: true,
      xcodeCloud: { progress, completion },
      paddockStatus: build.status,
      changed: prevStatus !== paddockStatus,
      testflightLink: build.testflightLink || null
    });
  } catch (err) {
    console.error('[Sync] Failed:', err.message);
    // Return the real error message so the UI can show something useful
    res.status(500).json({ error: err.message || 'Unknown sync error. Check server logs.' });
  }
});


module.exports = router;
