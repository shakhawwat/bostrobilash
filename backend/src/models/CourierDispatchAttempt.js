const mongoose = require('mongoose');

const courierDispatchAttemptSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    courierIntegrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourierIntegration',
      required: true,
      index: true
    },
    provider: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    merchantShipmentRef: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['reserved', 'booking', 'completed', 'uncertain', 'failed'],
      default: 'reserved',
      index: true
    },
    attemptNumber: {
      type: Number,
      default: 1
    },
    lockedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date,
      default: null
    },
    shipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourierShipment',
      default: null
    },
    consignmentId: {
      type: String,
      default: '',
      trim: true
    },
    trackingCode: {
      type: String,
      default: '',
      trim: true
    },
    error: {
      type: String,
      default: ''
    },
    reconciled: {
      type: Boolean,
      default: false
    },
    reconciledAt: {
      type: Date,
      default: null
    },
    reconciledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reconciliationNote: {
      type: String,
      default: ''
    },
    dispatchPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    rawResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

// CRITICAL ATOMIC LOCK:
// Unique partial index guaranteeing that at most ONE active reservation,
// in-flight booking, completed shipment, or uncertain attempt exists for an order.
courierDispatchAttemptSchema.index(
  { orderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['reserved', 'booking', 'completed', 'uncertain'] }
    }
  }
);

courierDispatchAttemptSchema.index({ merchantShipmentRef: 1 }, { unique: true });
courierDispatchAttemptSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('CourierDispatchAttempt', courierDispatchAttemptSchema);
