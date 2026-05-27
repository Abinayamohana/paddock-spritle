const express = require('express');
const Project = require('../models/Project');
const Build = require('../models/Build');
const CertificateAsset = require('../models/CertificateAsset');
const authMiddleware = require('../middlewares/authMiddleware');
const xcodeCloudService = require('../services/xcodeCloudService');
const testflightService = require('../services/testflightService');
const encryption = require('../utils/encryption');
const { validateYaml } = require('../utils/yamlValidator');

const router = express.Router();

const DEMO_MODE = process.env.DEMO_MODE === 'true';

// Map of in-memory logs for active Xcode Cloud build simulations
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

router.use(authMiddleware);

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
        XCODE_CLOUD_MOCK_LOGS.forEach((line) => {
          res.write(`data: ${JSON.stringify({ text: `[Xcode Cloud] ${line}` })}\n\n`);
        });
      }
      res.write(`data: ${JSON.stringify({ text: `🏁 Xcode Cloud run finished with status: ${build.status.toUpperCase()}` })}\n\n`);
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

module.exports = router;
