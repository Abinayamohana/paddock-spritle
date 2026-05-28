const express = require('express');
const Project = require('../models/Project');
const CertificateAsset = require('../models/CertificateAsset');
const AndroidAsset = require('../models/AndroidAsset');
const authMiddleware = require('../middlewares/authMiddleware');
const encryption = require('../utils/encryption');

const router = express.Router();

router.use(authMiddleware);

/**
 * GET /api/projects/:id/assets
 * Lists uploaded credential assets (Safe metadata only)
 */
router.get('/projects/:id/assets', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const assets = await CertificateAsset.find(
      { projectId: project._id },
      { encryptedValue: 0, iv: 0 } // Never return secrets
    ).sort({ createdAt: -1 });

    const androidAssets = await AndroidAsset.find(
      { projectId: project._id },
      { encryptedValue: 0, iv: 0 } // Never return secrets
    ).sort({ createdAt: -1 });

    res.json([...assets, ...androidAssets]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/projects/:id/assets/appstore-key
 * Upload and encrypt App Store Connect API Key (.p8 private key)
 */
router.post('/projects/:id/assets/appstore-key', async (req, res) => {
  const { fileName, fileData } = req.body;

  if (!fileName || !fileData) {
    return res.status(400).json({ error: 'Missing fileName or fileData (Base64 key text).' });
  }

  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // 1. Clean up older keys
    await CertificateAsset.deleteMany({ projectId: project._id, type: 'p8_key' });

    // 2. Encrypt with AES-256
    const fileEncrypted = encryption.encrypt(fileData);
    
    // 3. Save to database
    const keyAsset = new CertificateAsset({
      projectId: project._id,
      type: 'p8_key',
      fileName,
      encryptedValue: fileEncrypted.encryptedValue,
      iv: fileEncrypted.iv
    });
    
    await keyAsset.save();

    res.status(201).json({
      success: true,
      message: 'App Store Connect API private key (.p8) uploaded and encrypted successfully.',
      keyAsset: {
        id: keyAsset._id,
        fileName: keyAsset.fileName,
        type: keyAsset.type,
        createdAt: keyAsset.createdAt
      }
    });
  } catch (err) {
    console.error('App Store Connect key upload failure:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/projects/:id/assets/keystore
 * Upload and encrypt Android Keystore credentials (.jks / .keystore)
 */
router.post('/projects/:id/assets/keystore', async (req, res) => {
  const { fileName, fileData, alias, storePassword, keyPassword } = req.body;

  if (!fileName || !fileData || !alias || !storePassword || !keyPassword) {
    return res.status(400).json({ error: 'Missing required fields: fileName, fileData (Base64 keystore), alias, storePassword, keyPassword.' });
  }

  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // 1. Clean up older Android keystores
    await AndroidAsset.deleteMany({ projectId: project._id, type: 'keystore' });

    // 2. Encrypt credentials as packed JSON string
    const packedData = JSON.stringify({
      fileData,
      alias,
      storePassword,
      keyPassword
    });

    const fileEncrypted = encryption.encrypt(packedData);
    
    // 3. Save to database
    const keystoreAsset = new AndroidAsset({
      projectId: project._id,
      type: 'keystore',
      fileName,
      encryptedValue: fileEncrypted.encryptedValue,
      iv: fileEncrypted.iv
    });
    
    await keystoreAsset.save();

    res.status(201).json({
      success: true,
      message: 'Android Keystore and credentials uploaded successfully.',
      asset: {
        id: keystoreAsset._id,
        fileName: keystoreAsset.fileName,
        type: keystoreAsset.type,
        createdAt: keystoreAsset.createdAt
      }
    });
  } catch (err) {
    console.error('Android keystore upload failure:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/projects/:id/assets/firebase-service-account
 * Upload and encrypt Firebase Service Account JSON credentials
 */
router.post('/projects/:id/assets/firebase-service-account', async (req, res) => {
  const { fileName, fileData } = req.body;

  if (!fileName || !fileData) {
    return res.status(400).json({ error: 'Missing required fields: fileName, fileData.' });
  }

  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // 1. Clean up older service accounts
    await AndroidAsset.deleteMany({ projectId: project._id, type: 'firebase_service_account' });

    // 2. Encrypt content
    const fileEncrypted = encryption.encrypt(fileData);
    
    // 3. Save to database
    const saAsset = new AndroidAsset({
      projectId: project._id,
      type: 'firebase_service_account',
      fileName,
      encryptedValue: fileEncrypted.encryptedValue,
      iv: fileEncrypted.iv
    });
    
    await saAsset.save();

    res.status(201).json({
      success: true,
      message: 'Firebase Service Account credentials uploaded successfully.',
      asset: {
        id: saAsset._id,
        fileName: saAsset.fileName,
        type: saAsset.type,
        createdAt: saAsset.createdAt
      }
    });
  } catch (err) {
    console.error('Firebase Service Account upload failure:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/projects/:id/assets/firebase-from-github
 * Automatically fetch, encrypt and vault Firebase Service Account JSON from the GitHub repository
 */
router.post('/projects/:id/assets/firebase-from-github', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const githubService = require('../services/githubService');
    const decryptedToken = encryption.decrypt(req.user.accessTokenEncrypted, req.user.accessTokenIv).toString('utf8');

    // Try standard paths for the firebase service account json in the repo
    const candidatePaths = [
      'firebase-service-account.json',
      'service-account.json',
      'android/app/firebase-service-account.json',
      'android/firebase-service-account.json',
      'android/app/google-services.json'
    ];

    let fileContent = null;
    let foundPath = null;

    for (const path of candidatePaths) {
      try {
        fileContent = await githubService.getRepoFileContent(decryptedToken, project.githubRepo, project.githubBranch, path);
        foundPath = path;
        break; // Found it!
      } catch (err) {
        // Continue searching
      }
    }

    if (!fileContent) {
      return res.status(404).json({
        error: 'Firebase Service Account JSON file not found in repository. Checked paths: ' + candidatePaths.join(', ') + '. Please make sure the file is committed to your repository.'
      });
    }

    // Validate if it is a valid JSON
    try {
      JSON.parse(fileContent);
    } catch (e) {
      return res.status(400).json({ error: `File found at ${foundPath} but it is not a valid JSON file.` });
    }

    // Clean up older service accounts
    await AndroidAsset.deleteMany({ projectId: project._id, type: 'firebase_service_account' });

    // Encrypt content
    const fileEncrypted = encryption.encrypt(fileContent);
    
    // Save to database
    const saAsset = new AndroidAsset({
      projectId: project._id,
      type: 'firebase_service_account',
      fileName: foundPath.split('/').pop(),
      encryptedValue: fileEncrypted.encryptedValue,
      iv: fileEncrypted.iv
    });
    
    await saAsset.save();

    res.status(201).json({
      success: true,
      message: `Firebase Service Account JSON pulled from '${foundPath}' and securely vaulted!`,
      asset: {
        id: saAsset._id,
        fileName: saAsset.fileName,
        type: saAsset.type,
        createdAt: saAsset.createdAt
      }
    });
  } catch (err) {
    console.error('Firebase Service Account GitHub pull failure:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
