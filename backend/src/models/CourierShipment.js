const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    providerStatus: { type: String, default: '' },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const courierShipmentSchema = new mongoose.Schema(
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
    merchantAccountName: {
      type: String,
      default: '',
      trim: true
    },
    consignmentId: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    trackingCode: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    trackingUrl: {
      type: String,
      default: '',
      trim: true
    },
    internalStatus: {
      type: String,
      enum: [
        'draft',
        'pending_dispatch',
        'dispatched',
        'in_transit',
        'delivered',
        'partially_delivered',
        'returned',
        'cancelled',
        'failed'
      ],
      default: 'dispatched',
      index: true
    },
    providerStatus: {
      type: String,
      default: '',
      trim: true
    },
    parcelWeight: {
      type: Number,
      default: 0.5,
      min: 0
    },
    codAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    courierCharge: {
      type: Number,
      default: 0,
      min: 0
    },
    codFee: {
      type: Number,
      default: 0,
      min: 0
    },
    recipientName: {
      type: String,
      default: '',
      trim: true
    },
    recipientPhone: {
      type: String,
      default: '',
      trim: true
    },
    recipientAddress: {
      type: String,
      default: '',
      trim: true
    },
    dispatchedAt: {
      type: Date,
      default: Date.now
    },
    deliveredAt: {
      type: Date,
      default: null
    },
    returnedAt: {
      type: Date,
      default: null
    },
    lastSyncAt: {
      type: Date,
      default: null
    },
    settlementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CODSettlement',
      default: null
    },
    settlementStatus: {
      type: String,
      enum: ['unsettled', 'settled'],
      default: 'unsettled',
      index: true
    },
    statusHistory: [statusHistorySchema],
    dispatchPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    dispatchResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    notes: {
      type: String,
      default: '',
      trim: true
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

courierShipmentSchema.index({ orderNumber: 1, provider: 1 });
courierShipmentSchema.index(
  { orderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      internalStatus: {
        $in: [
          'draft',
          'pending_dispatch',
          'dispatched',
          'in_transit',
          'delivered',
          'partially_delivered',
          'returned'
        ]
      }
    }
  }
);
courierShipmentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('CourierShipment', courierShipmentSchema);
