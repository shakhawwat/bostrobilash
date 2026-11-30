const mongoose = require('mongoose');

const courierEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'connection_test',
        'shipment_created',
        'bulk_shipment',
        'status_sync',
        'settlement_created',
        'account_updated',
        'error'
      ],
      required: true,
      index: true
    },
    provider: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    courierIntegrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourierIntegration',
      default: null
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null
    },
    shipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourierShipment',
      default: null
    },
    status: {
      type: String,
      enum: ['success', 'failure', 'warning', 'info'],
      default: 'info'
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    performedByName: {
      type: String,
      default: 'Admin'
    },
    ipAddress: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

courierEventSchema.index({ createdAt: -1 });

module.exports = mongoose.model('CourierEvent', courierEventSchema);
