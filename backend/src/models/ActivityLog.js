const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    userName: {
      type: String,
      trim: true,
      default: 'System'
    },
    action: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    module: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    entityId: {
      type: String,
      trim: true,
      default: null
    },
    entityName: {
      type: String,
      trim: true,
      default: null
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    changes: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    result: {
      type: String,
      enum: ['success', 'failure'],
      default: 'success'
    },
    ipAddress: {
      type: String,
      trim: true,
      default: null
    },
    userAgent: {
      type: String,
      trim: true,
      default: null
    }
  },
  {
    timestamps: true
  }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ module: 1, action: 1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;
