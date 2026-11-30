const mongoose = require('mongoose');

const trackingEventLogSchema = new mongoose.Schema(
  {
    eventName: {
      type: String,
      required: true,
      index: true
    },
    eventId: {
      type: String,
      required: true,
      index: true
    },
    source: {
      type: String,
      enum: ['browser_pixel', 'server_capi'],
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['sent', 'accepted', 'failed', 'skipped'],
      required: true,
      index: true
    },
    orderNumber: {
      type: String,
      index: true,
      default: null
    },
    value: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'BDT'
    },
    errorMessage: {
      type: String,
      default: null
    },
    eventSourceUrl: {
      type: String,
      default: ''
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
      // Automatically expire records after 90 days to respect bounded log storage
      expires: 90 * 24 * 3600
    }
  },
  {
    timestamps: false
  }
);

// Compound index for queries filtering by date and event name
trackingEventLogSchema.index({ eventName: 1, createdAt: -1 });
trackingEventLogSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('TrackingEventLog', trackingEventLogSchema);
