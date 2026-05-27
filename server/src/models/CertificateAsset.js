const mongoose = require('mongoose');

const CertificateAssetSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  type: {
    type: String,
    enum: ['certificate', 'provisioning_profile', 'p8_key'],
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  encryptedValue: {
    type: String,
    required: true
  },
  iv: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('CertificateAsset', CertificateAssetSchema);
