const mongoose = require('mongoose');

const metaTrackingSettingsSchema = new mongoose.Schema(
  {
    isSingleton: {
      type: Boolean,
      default: true,
      unique: true
    },
    // Meta Pixel Config
    pixelEnabled: {
      type: Boolean,
      default: false
    },
    pixelId: {
      type: String,
      trim: true,
      default: ''
    },
    domain: {
      type: String,
      trim: true,
      default: 'bostrobilash.online'
    },
    eventTracking: {
      pageView: { type: Boolean, default: true },
      viewContent: { type: Boolean, default: true },
      search: { type: Boolean, default: true },
      addToCart: { type: Boolean, default: true },
      addToWishlist: { type: Boolean, default: true },
      initiateCheckout: { type: Boolean, default: true },
      purchase: { type: Boolean, default: true },
      contact: { type: Boolean, default: true }
    },
    // Conversions API (CAPI) Config
    capiEnabled: {
      type: Boolean,
      default: false
    },
    datasetId: {
      type: String,
      trim: true,
      default: ''
    },
    // Encrypted server-side access token
    encryptedAccessToken: {
      type: String,
      default: null
    },
    testEventCode: {
      type: String,
      trim: true,
      default: ''
    },
    // COD Conversion Strategy:
    // 'order_created': Send Purchase event immediately upon online order placement
    // 'delivery_confirmed': Send custom 'OrderPlaced' on creation, send 'Purchase' only upon delivered status
    purchaseStrategy: {
      type: String,
      enum: ['order_created', 'delivery_confirmed'],
      default: 'order_created'
    },
    // Consent and Diagnostics
    requireConsent: {
      type: Boolean,
      default: false
    },
    disableDevTraffic: {
      type: Boolean,
      default: true
    },
    lastUpdatedBy: {
      type: String,
      default: 'System'
    },
    lastTestConnectionAt: {
      type: Date,
      default: null
    },
    lastTestConnectionStatus: {
      type: String,
      enum: ['success', 'failed', 'none'],
      default: 'none'
    },
    lastTestConnectionMessage: {
      type: String,
      default: ''
    },
    lastSuccessfulEventAt: {
      type: Date,
      default: null
    },
    lastFailedEventAt: {
      type: Date,
      default: null
    },
    lastErrorMessage: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('MetaTrackingSettings', metaTrackingSettingsSchema);
