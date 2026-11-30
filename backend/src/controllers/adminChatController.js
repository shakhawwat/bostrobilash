const {
  ChatConversation,
  ChatMessage,
  ChatFAQ,
  ChatSettings,
} = require('../models');

/**
 * List Conversations for Admin with search, filter, pagination
 */
exports.getConversations = async (req, res) => {
  try {
    const { status = 'all', search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status !== 'all') {
      query.status = status;
    }

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { customerName: { $regex: s, $options: 'i' } },
        { customerPhone: { $regex: s, $options: 'i' } },
        { lastMessageText: { $regex: s, $options: 'i' } },
      ];
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const [conversations, total] = await Promise.all([
      ChatConversation.find(query)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10)),
      ChatConversation.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        conversations,
        pagination: {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          total,
          totalPages: Math.ceil(total / parseInt(limit, 10)),
        },
      },
    });
  } catch (error) {
    console.error('Admin getConversations error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Get Messages for a specific conversation
 */
exports.getConversationMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const { since } = req.query;

    const conversation = await ChatConversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const query = { conversationId: conversation._id };
    if (since && !isNaN(new Date(since).getTime())) {
      query.createdAt = { $gt: new Date(since) };
    }

    const messages = await ChatMessage.find(query).sort({ createdAt: 1 }).limit(100);

    return res.status(200).json({
      success: true,
      data: {
        conversation,
        messages,
      },
    });
  } catch (error) {
    console.error('Admin getConversationMessages error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Admin posts a reply to a conversation
 */
exports.replyMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { text, clientMessageId } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Reply text is required' });
    }

    const conversation = await ChatConversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const reply = await ChatMessage.create({
      conversationId: conversation._id,
      senderType: 'admin',
      senderId: req.user?._id || null,
      messageText: text.trim().slice(0, 2000),
      messageType: 'text',
      clientMessageId: clientMessageId || null,
    });

    conversation.status = 'active';
    conversation.mode = 'human';
    conversation.supportMode = 'human';
    conversation.lastMessageText = reply.messageText;
    conversation.lastMessagePreview = reply.messageText;
    conversation.lastMessageAt = new Date();
    conversation.unreadCustomerCount += 1;
    conversation.unreadAdminCount = 0; // mark admin side read
    await conversation.save();

    return res.status(201).json({
      success: true,
      data: {
        message: reply,
        conversation,
      },
    });
  } catch (error) {
    console.error('Admin replyMessage error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Update conversation status (resolve, reopen, mode)
 */
exports.updateConversationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, mode } = req.body;

    const conversation = await ChatConversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    if (status && ['active', 'waiting', 'resolved'].includes(status)) {
      conversation.status = status;
      if (status === 'resolved') {
        // Post system notification
        await ChatMessage.create({
          conversationId: conversation._id,
          senderType: 'system',
          messageText: 'কথোপকথনটি সমাধান হিসেবে চিহ্নিত করা হয়েছে। (Conversation marked as resolved)',
          messageType: 'system_event',
        });
      }
    }

    if (mode && ['bot', 'human'].includes(mode)) {
      conversation.mode = mode;
    }

    await conversation.save();

    return res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    console.error('Admin updateConversationStatus error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Mark conversation as read by admin
 */
exports.markConversationRead = async (req, res) => {
  try {
    const { id } = req.params;
    await ChatConversation.findByIdAndUpdate(id, { unreadAdminCount: 0 });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Admin markConversationRead error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Get Total Unread Count for Admin Sidebar
 */
exports.getUnreadSummary = async (req, res) => {
  try {
    const unreadCount = await ChatConversation.countDocuments({
      unreadAdminCount: { $gt: 0 },
    });
    const waitingCount = await ChatConversation.countDocuments({
      status: 'waiting',
    });

    return res.status(200).json({
      success: true,
      data: {
        unreadCount,
        waitingCount,
      },
    });
  } catch (error) {
    console.error('Admin getUnreadSummary error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Admin Presence Heartbeat
 */
exports.presenceHeartbeat = async (req, res) => {
  try {
    const { supportAvailable } = req.body;
    const update = { lastAdminActiveAt: new Date() };
    if (typeof supportAvailable === 'boolean') {
      update.supportAvailable = supportAvailable;
    }

    const settings = await ChatSettings.findOneAndUpdate({}, update, {
      new: true,
      upsert: true,
    });

    return res.status(200).json({
      success: true,
      data: {
        supportAvailable: settings.supportAvailable,
        lastAdminActiveAt: settings.lastAdminActiveAt,
      },
    });
  } catch (error) {
    console.error('Admin presenceHeartbeat error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * FAQ Management: List, Create, Update, Delete
 */
exports.getFAQs = async (req, res) => {
  try {
    const faqs = await ChatFAQ.find().sort({ displayOrder: 1, priority: -1 });
    return res.status(200).json({ success: true, data: faqs });
  } catch (error) {
    console.error('Admin getFAQs error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.createFAQ = async (req, res) => {
  try {
    const faq = await ChatFAQ.create(req.body);
    return res.status(201).json({ success: true, data: faq });
  } catch (error) {
    console.error('Admin createFAQ error:', error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateFAQ = async (req, res) => {
  try {
    const faq = await ChatFAQ.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!faq) {
      return res.status(404).json({ success: false, message: 'FAQ not found' });
    }
    return res.status(200).json({ success: true, data: faq });
  } catch (error) {
    console.error('Admin updateFAQ error:', error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteFAQ = async (req, res) => {
  try {
    const faq = await ChatFAQ.findByIdAndDelete(req.params.id);
    if (!faq) {
      return res.status(404).json({ success: false, message: 'FAQ not found' });
    }
    return res.status(200).json({ success: true, message: 'FAQ deleted' });
  } catch (error) {
    console.error('Admin deleteFAQ error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Chat Settings: Get and Update
 */
exports.getSettings = async (req, res) => {
  try {
    let settings = await ChatSettings.findOne();
    if (!settings) settings = await ChatSettings.create({});
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error('Admin getSettings error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const settings = await ChatSettings.findOneAndUpdate({}, req.body, {
      new: true,
      upsert: true,
    });
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error('Admin updateSettings error:', error);
    return res.status(400).json({ success: false, message: error.message });
  }
};
