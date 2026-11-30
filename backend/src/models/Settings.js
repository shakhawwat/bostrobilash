const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      required: true,
      default: 'বস্ত্রবিলাস'
    },
    tagline: {
      type: String,
      required: true,
      default: 'আভিজাত্যের প্রতিটি বুনন'
    },
    currency: {
      type: String,
      required: true,
      default: 'BDT'
    },
    locale: {
      type: String,
      required: true,
      default: 'bn-BD'
    },
    timezone: {
      type: String,
      required: true,
      default: 'Asia/Dhaka'
    },
    logo: {
      type: String,
      default: '/brand/logo.png'
    },
    contactEmail: {
      type: String,
      trim: true,
      default: ''
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '+8801791819719'
    },
    address: {
      type: String,
      trim: true,
      default: ''
    },
    socialLinks: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      whatsapp: { type: String, default: '' }
    },
    cashOnDeliveryEnabled: {
      type: Boolean,
      default: true
    },
    maintenanceMode: {
      type: Boolean,
      default: false
    },
    isSingleton: {
      type: Boolean,
      default: true,
      unique: true
    }
  },
  {
    timestamps: true
  }
);

// Enforce singleton configuration
settingsSchema.pre('save', async function (next) {
  if (this.isNew) {
    const existing = await this.constructor.findOne({ isSingleton: true });
    if (existing) {
      return next(new Error('Settings singleton already exists. Update the existing document instead.'));
    }
  }
  next();
});

module.exports = mongoose.model('Settings', settingsSchema);
