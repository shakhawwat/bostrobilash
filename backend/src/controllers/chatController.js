const crypto = require('crypto');
const {
  ChatConversation,
  ChatMessage,
  ChatFAQ,
  ChatSettings,
} = require('../models');
const { matchFAQ, isHumanAgentRequest } = require('../utils/faqEngine');

const GUEST_COOKIE_NAME = 'bb_chat_guest';

// Helper to hash session token
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Helper to determine admin availability
function isAdminOnline(settings) {
  if (!settings || !settings.supportAvailable || !settings.humanSupportEnabled) {
    return false;
  }
  const lastActive = settings.lastAdminActiveAt
    ? new Date(settings.lastAdminActiveAt).getTime()
    : 0;
  // Online if active in past 90 seconds
  return Date.now() - lastActive < 90000;
}

/**
 * Public Chat Configuration & FAQ quick replies
 */
exports.getConfig = async (req, res) => {
  try {
    let settings = await ChatSettings.findOne();
    if (!settings) {
      settings = await ChatSettings.create({});
    }

    const online = isAdminOnline(settings);

    const faqs = await ChatFAQ.find({ isActive: true, showAsQuickReply: true })
      .sort({ displayOrder: 1, priority: -1 })
      .select('questionBn questionEn answerBn answerEn category pageLink displayOrder');

    return res.status(200).json({
      success: true,
      data: {
        chatbotEnabled: settings.chatbotEnabled,
        humanSupportEnabled: settings.humanSupportEnabled,
        isOnline: online,
        whatsappNumber: settings.whatsappNumber,
        whatsappUrl: settings.whatsappUrl,
        welcomeMessageBn: settings.welcomeMessageBn,
        welcomeMessageEn: settings.welcomeMessageEn,
        offlineMessageBn: settings.offlineMessageBn,
        offlineMessageEn: settings.offlineMessageEn,
        faqs,
      },
    });
  } catch (error) {
    console.error('Chat getConfig error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Initialize or restore guest session & active conversation
 */
exports.initSession = async (req, res) => {
  try {
    let rawToken = req.cookies?.[GUEST_COOKIE_NAME] || req.headers['x-chat-guest-token'];

    let isNew = false;
    if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 16) {
      rawToken = crypto.randomBytes(24).toString('hex');
      isNew = true;
    }

    const sessionHash = hashToken(rawToken);

    // Find latest non-resolved or active conversation for this guest
    let conversation = await ChatConversation.findOne({
      guestSessionHash: sessionHash,
    }).sort({ updatedAt: -1 });

    let settings = await ChatSettings.findOne();
    if (!settings) settings = await ChatSettings.create({});

    // If no conversation exists or previous is resolved, create one
    if (!conversation) {
      conversation = await ChatConversation.create({
        guestSessionHash: sessionHash,
        status: 'active',
        mode: settings.chatbotEnabled ? 'bot' : 'human',
        lastMessageText:
          req.body?.language === 'en'
            ? settings.welcomeMessageEn
            : settings.welcomeMessageBn,
        lastMessagePreview:
          req.body?.language === 'en'
            ? settings.welcomeMessageEn
            : settings.welcomeMessageBn,
        lastMessageAt: new Date(),
        language: req.body?.language === 'en' ? 'en' : 'bn',
      });

      // Insert initial bot welcome message
      await ChatMessage.create({
        conversationId: conversation._id,
        senderType: 'bot',
        messageText:
          conversation.language === 'en'
            ? settings.welcomeMessageEn
            : settings.welcomeMessageBn,
        messageType: 'text',
      });
    }

    // Set guest cookie if new
    if (isNew) {
      res.cookie(GUEST_COOKIE_NAME, rawToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 90 * 24 * 60 * 60 * 1000, // 90 days
      });
    }

    const online = isAdminOnline(settings);

    return res.status(200).json({
      success: true,
      data: {
        guestToken: rawToken,
        conversationId: conversation._id,
        id: conversation._id,
        _id: conversation._id,
        status: conversation.status,
        mode: conversation.mode,
        isOnline: online,
        unreadCustomerCount: conversation.unreadCustomerCount || 0,
      },
    });
  } catch (error) {
    console.error('Chat initSession error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Fetch messages for the active conversation with cursor pagination
 */
exports.getMessages = async (req, res) => {
  try {
    const rawToken = req.cookies?.[GUEST_COOKIE_NAME] || req.headers['x-chat-guest-token'];
    if (!rawToken) {
      return res.status(401).json({ success: false, message: 'Guest session required' });
    }

    const sessionHash = hashToken(rawToken);
    const conversation = await ChatConversation.findOne({ guestSessionHash: sessionHash }).sort({
      updatedAt: -1,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const { since } = req.query;
    const query = { conversationId: conversation._id };
    if (since && !isNaN(new Date(since).getTime())) {
      query.createdAt = { $gt: new Date(since) };
    }

    const messages = await ChatMessage.find(query).sort({ createdAt: 1 }).limit(100);

    let settings = await ChatSettings.findOne();
    const online = isAdminOnline(settings);

    return res.status(200).json({
      success: true,
      data: {
        conversation: {
          id: conversation._id,
          status: conversation.status,
          mode: conversation.mode,
          isOnline: online,
          unreadCustomerCount: conversation.unreadCustomerCount || 0,
        },
        messages,
      },
    });
  } catch (error) {
    console.error('Chat getMessages error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Customer sends a message
 */
exports.postMessage = async (req, res) => {
  try {
    const rawToken = req.cookies?.[GUEST_COOKIE_NAME] || req.headers['x-chat-guest-token'];
    if (!rawToken) {
      return res.status(401).json({ success: false, message: 'Guest session required' });
    }

    const sessionHash = hashToken(rawToken);
    let conversation = await ChatConversation.findOne({ guestSessionHash: sessionHash }).sort({
      updatedAt: -1,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const { text, clientMessageId, language = 'bn', customerInfo } = req.body;
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Message text is required' });
    }

    const trimmedText = text.trim().slice(0, 2000);
    const isEn = language === 'en';

    // If client supplied customer contact info
    if (customerInfo) {
      if (customerInfo.name) conversation.customerName = customerInfo.name;
      if (customerInfo.phone) conversation.customerPhone = customerInfo.phone;
    }

    // Save Customer Message
    let customerMessage;
    try {
      const msgData = {
        conversationId: conversation._id,
        senderType: 'customer',
        messageText: trimmedText,
        messageType: 'text',
      };
      if (clientMessageId) {
        msgData.clientMessageId = clientMessageId;
      }
      customerMessage = await ChatMessage.create(msgData);
    } catch (dbErr) {
      // Handle deduplication by clientMessageId
      if (dbErr.code === 11000 && clientMessageId) {
        const existing = await ChatMessage.findOne({
          conversationId: conversation._id,
          clientMessageId,
        });
        return res.status(200).json({ success: true, data: { message: existing } });
      }
      throw dbErr;
    }

    conversation.lastMessageText = trimmedText;
    conversation.lastMessagePreview = trimmedText;
    conversation.lastMessageAt = new Date();

    let settings = await ChatSettings.findOne();
    if (!settings) settings = await ChatSettings.create({});

    const repliesToReturn = [customerMessage];

    // If conversation is resolved, re-open it
    if (conversation.status === 'resolved') {
      conversation.status = 'active';
    }

    // 1. Check if user is asking for Human Support
    const wantsHuman = isHumanAgentRequest(trimmedText);

    if (wantsHuman && conversation.mode !== 'human') {
      conversation.mode = 'human';
      conversation.status = 'waiting';
      conversation.unreadAdminCount += 1;
      await conversation.save();

      const online = isAdminOnline(settings);
      const handoverNotice = isEn
        ? online
          ? "You have been connected to our human support queue. A representative will join shortly!"
          : settings.offlineMessageEn
        : online
        ? "আপনাকে মানব সহায়তার লাইনে যুক্ত করা হয়েছে। আমাদের প্রতিনিধি শীঘ্রই আপনার সাথে যোগ দেবেন!"
        : settings.offlineMessageBn;

      const botReply = await ChatMessage.create({
        conversationId: conversation._id,
        senderType: 'system',
        messageText: handoverNotice,
        messageType: 'handover_request',
      });
      repliesToReturn.push(botReply);

      return res.status(201).json({
        success: true,
        data: {
          conversation: {
            id: conversation._id,
            status: conversation.status,
            mode: conversation.mode,
            unreadAdminCount: conversation.unreadAdminCount,
          },
          newMessages: repliesToReturn,
        },
      });
    }

    // 2. If in BOT mode and chatbot enabled
    if (conversation.mode === 'bot' && settings.chatbotEnabled) {
      const allFaqs = await ChatFAQ.find({ isActive: true });
      const matched = matchFAQ(trimmedText, allFaqs);

      if (matched) {
        const faq = matched.faq;
        const answer = isEn ? faq.answerEn : faq.answerBn;

        const botReply = await ChatMessage.create({
          conversationId: conversation._id,
          senderType: 'bot',
          messageText: answer,
          messageType: 'faq_answer',
          faqId: faq._id,
        });
        repliesToReturn.push(botReply);
        conversation.lastMessageText = answer;
        conversation.lastMessagePreview = answer;
      } else {
        // Fallback message with human handover prompt
        const fallbackText = isEn ? settings.fallbackMessageEn : settings.fallbackMessageBn;
        const botReply = await ChatMessage.create({
          conversationId: conversation._id,
          senderType: 'bot',
          messageText: fallbackText,
          messageType: 'text',
          quickReplies: [
            {
              id: 'agent_handover',
              labelBn: 'প্রতিনিধির সাথে কথা বলুন',
              labelEn: 'Chat with an Agent',
              payload: 'REQUEST_HUMAN_AGENT',
            },
          ],
        });
        repliesToReturn.push(botReply);
        conversation.lastMessageText = fallbackText;
        conversation.lastMessagePreview = fallbackText;
      }

      await conversation.save();

      return res.status(201).json({
        success: true,
        data: {
          conversation: {
            id: conversation._id,
            status: conversation.status,
            mode: conversation.mode,
          },
          newMessages: repliesToReturn,
        },
      });
    }

    // 3. In HUMAN mode -> Notify Admin
    conversation.status = 'waiting';
    conversation.unreadAdminCount += 1;
    await conversation.save();

    return res.status(201).json({
      success: true,
      data: {
        conversation: {
          id: conversation._id,
          status: conversation.status,
          mode: conversation.mode,
        },
        newMessages: repliesToReturn,
      },
    });
  } catch (error) {
    console.error('Chat postMessage error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Explicit Handover Request
 */
exports.requestHandover = async (req, res) => {
  try {
    const rawToken = req.cookies?.[GUEST_COOKIE_NAME] || req.headers['x-chat-guest-token'];
    if (!rawToken) {
      return res.status(401).json({ success: false, message: 'Guest session required' });
    }

    const sessionHash = hashToken(rawToken);
    let conversation = await ChatConversation.findOne({ guestSessionHash: sessionHash }).sort({
      updatedAt: -1,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const isEn = req.body?.language === 'en';
    let settings = await ChatSettings.findOne();
    if (!settings) settings = await ChatSettings.create({});

    const online = isAdminOnline(settings);
    const handoverText = isEn
      ? online
        ? "Connected to our customer support queue. A representative will be with you shortly!"
        : settings.offlineMessageEn
      : online
      ? "আমাদের কাস্টমার কেয়ার প্রতিনিধির সাথে যুক্ত করা হয়েছে। শীঘ্রই একজন প্রতিনিধি উত্তর দেবেন!"
      : settings.offlineMessageBn;

    conversation.mode = 'human';
    conversation.status = 'waiting';
    conversation.unreadAdminCount += 1;
    conversation.lastMessageText = handoverText;
    conversation.lastMessagePreview = handoverText;
    await conversation.save();

    const notice = await ChatMessage.create({
      conversationId: conversation._id,
      senderType: 'system',
      messageText: handoverText,
      messageType: 'handover_request',
    });

    return res.status(200).json({
      success: true,
      data: {
        conversation: {
          id: conversation._id,
          status: conversation.status,
          mode: conversation.mode,
        },
        message: notice,
      },
    });
  } catch (error) {
    console.error('Chat requestHandover error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Mark Customer Messages as Read
 */
exports.markRead = async (req, res) => {
  try {
    const rawToken = req.cookies?.[GUEST_COOKIE_NAME] || req.headers['x-chat-guest-token'];
    if (!rawToken) {
      return res.status(401).json({ success: false, message: 'Guest session required' });
    }

    const sessionHash = hashToken(rawToken);
    await ChatConversation.updateOne(
      { guestSessionHash: sessionHash },
      { $set: { unreadCustomerCount: 0 } }
    );

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Chat markRead error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
