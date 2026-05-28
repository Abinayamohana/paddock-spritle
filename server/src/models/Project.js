const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  githubRepo: {
    type: String,
    required: true
  },
  githubBranch: {
    type: String,
    required: true
  },
  bundleId: {
    type: String
  },
  appStoreAppId: {
    type: String
  },
  xcodeCloudWorkflowId: {
    type: String
  },
  platform: {
    type: String,
    enum: ['ios', 'android'],
    default: 'ios'
  },
  yamlConfig: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Project', ProjectSchema);
