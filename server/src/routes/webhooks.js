const express = require('express');
const Build = require('../models/Build');
const Project = require('../models/Project');
const CertificateAsset = require('../models/CertificateAsset');
const testflightService = require('../services/testflightService');
const encryption = require('../utils/encryption');

const router = express.Router();

const DEMO_MODE = process.env.DEMO_MODE === 'true';

/**
 * POST /api/webhooks/xcode-cloud
 * Receiver endpoint for Apple Xcode Cloud webhook notifications
 */
router.post('/xcode-cloud', async (req, res) => {
  const payload = req.body;
  console.log('[Webhook Raw Payload Received]:', JSON.stringify(payload, null, 2));
  
  // Extract build run data from Apple's webhook event body
  const ciBuildRun = payload?.data;
  
  if (!ciBuildRun) {
    return res.status(400).json({ error: 'Payload data is missing.' });
  }

  // Fallback handler for standard TestFlight "builds" webhook event
  if (ciBuildRun.type === 'builds') {
    const version = ciBuildRun.attributes?.version; // e.g. "4"
    const processingState = ciBuildRun.attributes?.processingState; // VALID, PROCESSING, INVALID, FAILED
    const appId = ciBuildRun.relationships?.app?.data?.id;

    console.log(`[TestFlight Webhook Fallback] App: ${appId}, Build: ${version}, State: ${processingState}`);

    try {
      const project = await Project.findOne({ appStoreAppId: appId });
      if (!project) {
        return res.status(404).json({ error: `Associated Paddock project for App Store ID ${appId} not found.` });
      }

      // Find the latest active build in queued or in_progress state
      const build = await Build.findOne({ 
        projectId: project._id, 
        status: { $in: ['queued', 'in_progress'] } 
      }).sort({ createdAt: -1 });

      if (!build) {
        return res.status(200).json({ message: 'No active Paddock build in progress to update.' });
      }

      if (processingState === 'VALID') {
        build.status = 'success';
        build.finishedAt = new Date();
        build.testflightLink = `https://appstoreconnect.apple.com/apps/${appId}/testflight/ios`;
        await build.save();
        console.log(`[Webhook success] Build #${build.buildNumber} marked success via TestFlight status.`);
      } else if (processingState === 'FAILED' || processingState === 'INVALID') {
        build.status = 'failure';
        build.finishedAt = new Date();
        await build.save();
      } else if (processingState === 'PROCESSING') {
        build.status = 'in_progress';
        await build.save();
      }

      return res.json({ success: true, message: 'TestFlight build status mapped successfully.' });
    } catch (err) {
      console.error('TestFlight Webhook processing failed:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  // Handler for Build Upload Status Updated webhook event
  if (ciBuildRun.type === 'buildUploadStateUpdated') {
    const newState = ciBuildRun.attributes?.newState; // e.g. "COMPLETE", "FAILED"
    console.log(`[Build Upload Webhook] State: ${newState}`);

    try {
      // Find the latest active build in queued or in_progress state
      const build = await Build.findOne({ 
        status: { $in: ['queued', 'in_progress'] } 
      }).sort({ createdAt: -1 });

      if (!build) {
        return res.status(200).json({ message: 'No active Paddock build in progress to update.' });
      }

      if (newState === 'COMPLETE') {
        build.status = 'in_progress';
        
        // Find associated project to store standard URLs
        const project = await Project.findById(build.projectId);
        const appId = project?.appStoreAppId || '1082415';
        
        build.logsUrl = `https://appstoreconnect.apple.com/apps/${appId}/xcode-cloud`;
        build.artifactUrl = `https://appstoreconnect.apple.com/apps/${appId}/xcode-cloud`;
        
        await build.save();
        console.log(`[Webhook Update] Build #${build.buildNumber} marked IN_PROGRESS via Build Upload Complete.`);
      } else if (newState === 'FAILED') {
        build.status = 'failure';
        build.finishedAt = new Date();
        await build.save();
        console.log(`[Webhook Failure] Build #${build.buildNumber} marked failed via Build Upload Failure.`);
      }

      return res.json({ success: true, message: 'Build Upload state mapped successfully.' });
    } catch (err) {
      console.error('Build Upload Webhook failed:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  if (ciBuildRun.type !== 'ciBuildRuns') {
    return res.status(400).json({ error: 'Payload is not a valid ciBuildRuns or builds event.' });
  }

  const buildRunId = ciBuildRun.id;
  const progress = ciBuildRun.attributes?.executionProgress; // PENDING, RUNNING, COMPLETE
  const completion = ciBuildRun.attributes?.completionStatus; // SUCCEEDED, FAILED, ERRORED, CANCELLED

  console.log(`[Xcode Cloud Webhook] Run: ${buildRunId}, Progress: ${progress}, Completion: ${completion}`);

  try {
    // 1. Fetch matching build record — try exact match first, then fall back to latest active build
    let build = await Build.findOne({ xcodeCloudBuildId: buildRunId });
    if (!build) {
      console.warn(`[Xcode Cloud Webhook] No build matched xcodeCloudBuildId="${buildRunId}", falling back to latest active build.`);
      build = await Build.findOne({
        status: { $in: ['queued', 'in_progress'] }
      }).sort({ createdAt: -1 });
    }
    if (!build) {
      return res.status(404).json({ error: `Build record with Xcode Cloud ID "${buildRunId}" not found and no active builds exist.` });
    }

    // 2. Process progress and completion states
    if (progress === 'RUNNING') {
      build.status = 'in_progress';
      await build.save();
    } else if (progress === 'COMPLETE') {
      let finalStatus = 'failure';
      
      if (completion === 'SUCCEEDED') {
        finalStatus = 'success';
      } else if (completion === 'CANCELLED') {
        finalStatus = 'cancelled';
      }

      build.status = finalStatus;
      build.finishedAt = new Date();
      build.logsUrl = `https://appstoreconnect.apple.com/apps/${build.projectId}/xcode-cloud`;
      build.artifactUrl = `https://appstoreconnect.apple.com/apps/${build.projectId}/xcode-cloud`;

      // 3. Resolve TestFlight details on success
      if (finalStatus === 'success') {
        try {
          const project = await Project.findById(build.projectId);
          const p8Asset = await CertificateAsset.findOne({ projectId: project._id, type: 'p8_key' });
          
          const yaml = require('js-yaml');
          const config = yaml.load(project.yamlConfig);

          if (p8Asset && config && config.app_store_connect) {
            const decryptedBase64 = encryption.decrypt(p8Asset.encryptedValue, p8Asset.iv).toString('utf8');
            const rawP8 = Buffer.from(decryptedBase64, 'base64').toString('utf8');
            const tfInfo = await testflightService.fetchLatestBuildInfo(
              config.app_store_connect.key_id,
              config.app_store_connect.issuer_id,
              rawP8,
              project.bundleId
            );

            if (tfInfo && tfInfo.testflightLink) {
              build.testflightLink = tfInfo.testflightLink;
            }
          }
        } catch (ascErr) {
          console.warn('Could not query App Store Connect details for TestFlight, using fallback:', ascErr.message);
          build.testflightLink = 'https://testflight.apple.com/join/Paddock9';
        }
      }

      await build.save();
      console.log(`[Xcode Cloud Webhook] Build #${build.buildNumber} completed with status: ${finalStatus.toUpperCase()}`);
    }

    res.json({ success: true, message: 'Xcode Cloud webhook processed successfully.' });
  } catch (err) {
    console.error('Xcode Cloud Webhook failed:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/webhooks/xcode-cloud/simulate
 * Developer endpoint to simulate webhook callback signals
 */
router.post('/xcode-cloud/simulate', async (req, res) => {
  const { buildId, status } = req.body;

  if (!buildId || !status) {
    return res.status(400).json({ error: 'Missing required parameters: buildId, status.' });
  }

  try {
    const build = await Build.findById(buildId);
    if (!build) {
      return res.status(404).json({ error: 'Build not found.' });
    }

    const payload = {
      data: {
        id: build.xcodeCloudBuildId || 'mock-build-run-id-999',
        type: 'ciBuildRuns',
        attributes: {
          executionProgress: 'COMPLETE',
          completionStatus: status.toUpperCase() === 'SUCCESS' ? 'SUCCEEDED' : 'FAILED'
        }
      }
    };

    // Forward internally to webhook route
    const axios = require('axios');
    const PORT = process.env.PORT || 4000;
    
    await axios.post(`http://127.0.0.1:${PORT}/api/webhooks/xcode-cloud`, payload);
    
    res.json({ success: true, message: 'Simulated Apple webhook dispatched successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/webhooks/github-actions
 * Receiver endpoint for GitHub Actions workflow callback notifications
 */
router.post('/github-actions', async (req, res) => {
  const payload = req.body;
  const token = req.headers['x-paddock-token'];

  console.log('[GitHub Actions Webhook Received]:', JSON.stringify(payload, null, 2));

  // Validate callback authorization token (optional security guard matching backend secret)
  const EXPECTED_TOKEN = process.env.JWT_SECRET || 'PADDOCK_HMAC_SECRET';
  if (token && token !== EXPECTED_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized webhook access token.' });
  }

  const { buildId, platform, runId, status } = payload;

  if (!buildId) {
    return res.status(400).json({ error: 'Missing Paddock buildId in callback payload.' });
  }

  try {
    const build = await Build.findById(buildId);
    if (!build) {
      return res.status(404).json({ error: `Paddock build record for ID ${buildId} not found.` });
    }

    build.xcodeCloudBuildId = runId || build.xcodeCloudBuildId;
    build.platform = platform || 'android';

    let mappedStatus = 'in_progress';
    if (status === 'success') {
      mappedStatus = 'success';
      build.finishedAt = new Date();
      
      // Fetch Firebase install link
      try {
        const Project = require('../models/Project');
        const AndroidAsset = require('../models/AndroidAsset');
        const firebaseService = require('../services/firebaseService');
        
        const project = await Project.findById(build.projectId);
        const firebaseAsset = await AndroidAsset.findOne({ projectId: project._id, type: 'firebase_service_account' });
        
        let appId = '1:123456789:android:abc123';
        if (project.yamlConfig) {
          const yaml = require('js-yaml');
          const config = yaml.load(project.yamlConfig);
          appId = config?.firebase?.app_id || appId;
        }

        if (firebaseAsset) {
          const decryptedFirebaseJson = encryption.decrypt(firebaseAsset.encryptedValue, firebaseAsset.iv).toString('utf8');
          const releaseLink = await firebaseService.fetchFirebaseReleaseLink(appId, decryptedFirebaseJson);
          build.firebaseLink = releaseLink;
        }
      } catch (fbErr) {
        console.warn('[Webhook Firebase] Could not fetch Firebase App Distribution release link:', fbErr.message);
        build.firebaseLink = `https://appdistribution.firebase.google.com/testerapps/paddock-fallback`;
      }
      
      build.artifactUrl = `https://github.com/${payload.repository || 'owner/repo'}/actions/runs/${runId}`;
    } else if (status === 'failure' || status === 'failed') {
      mappedStatus = 'failure';
      build.finishedAt = new Date();
    } else if (status === 'cancelled') {
      mappedStatus = 'cancelled';
      build.finishedAt = new Date();
    } else {
      mappedStatus = 'in_progress';
    }

    build.status = mappedStatus;
    await build.save();

    console.log(`[GitHub Actions Webhook] Build #${build.buildNumber} mapped successfully to: ${mappedStatus.toUpperCase()}`);
    res.json({ success: true, message: 'GitHub Actions build status synchronized successfully.' });
  } catch (err) {
    console.error('GitHub Actions Webhook mapping failed:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
