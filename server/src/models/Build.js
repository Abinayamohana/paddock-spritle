const mongoose = require('mongoose');

const BuildSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  xcodeCloudBuildId: {
    type: String
  },
  platform: {
    type: String,
    enum: ['ios', 'android'],
    default: 'ios',
    required: true
  },
  buildType: {
    type: String,
    enum: ['apk', 'aab']
  },
  status: {
    type: String,
    enum: ['queued', 'in_progress', 'success', 'failure', 'cancelled'],
    default: 'queued'
  },
  logsUrl: {
    type: String
  },
  artifactUrl: {
    type: String
  },
  testflightLink: {
    type: String
  },
  firebaseLink: {
    type: String
  },
  buildNumber: {
    type: Number,
    required: true
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  finishedAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Build', BuildSchema);
