const mongoose = require('mongoose');

const chatConversationSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
      default: () => 'conv_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8),
      unique: true,
      index: true
    },
    guestSessionHash: {
      type: String,
      required: true,
      index: true
    },
    customerName: {
      type: String,
      trim: true,
      default: ''
    },
    customerPhone: {
      type: String,
      trim: true,
      default: ''
    },
    language: {
      type: String,
      enum: ['bn', 'en'],
      default: 'bn'
    },
    status: {
      type: String,
      enum: ['bot', 'waiting', 'active', 'resolved'],
      default: 'active',
      index: true
    },
    mode: {
      type: String,
      enum: ['bot', 'human'],
      default: 'bot',
      index: true
    },
    supportMode: {
      type: String,
      enum: ['bot', 'human'],
      default: 'bot',
      index: true
    },
    assignedAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    unreadAdminCount: {
      type: Number,
      default: 0
    },
    unreadCustomerCount: {
      type: Number,
      default: 0
    },
    lastMessagePreview: {
      type: String,
      default: ''
    },
    lastMessageText: {
      type: String,
      default: ''
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

chatConversationSchema.index({ guestSessionHash: 1, status: 1 });
chatConversationSchema.index({ status: 1, lastMessageAt: -1 });

module.exports = mongoose.model('ChatConversation', chatConversationSchema);
