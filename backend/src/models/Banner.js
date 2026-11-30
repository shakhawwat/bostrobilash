const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: ''
    },
    titleEn: {
      type: String,
      trim: true,
      default: ''
    },
    subtitle: {
      type: String,
      trim: true,
      default: ''
    },
    subtitleEn: {
      type: String,
      trim: true,
      default: ''
    },
    image: {
      type: String,
      required: [true, 'Banner image URL is required'],
      trim: true
    },
    imageEn: {
      type: String,
      trim: true,
      default: ''
    },
    mobileImage: {
      type: String,
      trim: true,
      default: ''
    },
    mobileImageEn: {
      type: String,
      trim: true,
      default: ''
    },
    buttonText: {
      type: String,
      trim: true,
      default: ''
    },
    buttonTextEn: {
      type: String,
      trim: true,
      default: ''
    },
    targetUrl: {
      type: String,
      trim: true,
      default: ''
    },
    sortOrder: {
      type: Number,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

bannerSchema.index({ isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('Banner', bannerSchema);
