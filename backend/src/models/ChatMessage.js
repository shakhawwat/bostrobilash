const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatConversation',
      required: true,
      index: true,
    },
    senderType: {
      type: String,
      enum: ['customer', 'bot', 'admin', 'system'],
      required: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    messageText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    messageType: {
      type: String,
      enum: ['text', 'faq_answer', 'quick_reply', 'system_event', 'handover_request'],
      default: 'text',
    },
    faqId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatFAQ',
      default: null,
    },
    quickReplies: [
      {
        id: String,
        labelBn: String,
        labelEn: String,
        payload: String,
      },
    ],
    clientMessageId: {
      type: String,
      trim: true,
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for client deduplication per conversation
chatMessageSchema.index(
  { conversationId: 1, clientMessageId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMessageId: { $type: 'string' } },
  }
);

// Cursor pagination index
chatMessageSchema.index({ conversationId: 1, createdAt: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
