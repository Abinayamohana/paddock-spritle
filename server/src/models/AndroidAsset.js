const mongoose = require('mongoose');

const AndroidAssetSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  type: {
    type: String,
    enum: ['keystore', 'firebase_service_account'],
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

module.exports = mongoose.model('AndroidAsset', AndroidAssetSchema);
