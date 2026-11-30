const mongoose = require('mongoose');

const encryptedDataSchema = new mongoose.Schema(
  {
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    ciphertext: { type: String, required: true }
  },
  { _id: false }
);

const courierIntegrationSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    accountName: {
      type: String,
      required: true,
      trim: true
    },
    environment: {
      type: String,
      enum: ['production', 'sandbox'],
      default: 'production'
    },
    credentialsEncrypted: {
      type: encryptedDataSchema,
      required: true
    },
    tokensEncrypted: {
      type: encryptedDataSchema,
      default: null
    },
    settings: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    connectionStatus: {
      type: String,
      enum: ['connected', 'failed', 'disconnected', 'pending'],
      default: 'pending',
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    isDefault: {
      type: Boolean,
      default: false,
      index: true
    },
    lastConnectionTestAt: {
      type: Date,
      default: null
    },
    lastConnectionError: {
      type: String,
      default: ''
    },
    lastSyncAt: {
      type: Date,
      default: null
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

courierIntegrationSchema.index({ provider: 1, accountName: 1 });

module.exports = mongoose.model('CourierIntegration', courierIntegrationSchema);
