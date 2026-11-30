const mongoose = require('mongoose');

const chatFAQSchema = new mongoose.Schema(
  {
    questionBn: {
      type: String,
      required: true,
      trim: true,
    },
    questionEn: {
      type: String,
      required: true,
      trim: true,
    },
    answerBn: {
      type: String,
      required: true,
      trim: true,
    },
    answerEn: {
      type: String,
      required: true,
      trim: true,
    },
    keywords: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    category: {
      type: String,
      enum: ['order', 'delivery', 'payment', 'product', 'return', 'general'],
      default: 'general',
      index: true,
    },
    priority: {
      type: Number,
      default: 0,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    pageLink: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    showAsQuickReply: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

chatFAQSchema.index({ isActive: 1, displayOrder: 1, priority: -1 });

module.exports = mongoose.model('ChatFAQ', chatFAQSchema);
