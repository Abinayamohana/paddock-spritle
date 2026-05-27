const express = require('express');
const Project = require('../models/Project');
const CertificateAsset = require('../models/CertificateAsset');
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

    res.json(assets);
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

module.exports = router;
