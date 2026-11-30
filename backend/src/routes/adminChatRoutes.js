const express = require('express');
const router = express.Router();
const adminChatController = require('../controllers/adminChatController');
const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');

// All admin chat routes require admin authentication
router.use(requireAdminAuth);

// Disable caching for admin live chat endpoints
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Summary & Heartbeat
router.get('/unread-summary', requirePermission('chat.view'), adminChatController.getUnreadSummary);
router.post('/presence', requirePermission('chat.view'), verifyCsrfToken, adminChatController.presenceHeartbeat);

// Conversations
router.get('/conversations', requirePermission('chat.view'), adminChatController.getConversations);
router.get('/conversations/:id/messages', requirePermission('chat.view'), adminChatController.getConversationMessages);
router.post('/conversations/:id/reply', requirePermission('chat.reply'), verifyCsrfToken, adminChatController.replyMessage);
router.patch('/conversations/:id/status', requirePermission('chat.edit'), verifyCsrfToken, adminChatController.updateConversationStatus);
router.post('/conversations/:id/read', requirePermission('chat.view'), verifyCsrfToken, adminChatController.markConversationRead);

// FAQ Management
router.get('/faqs', requirePermission('chat.view'), adminChatController.getFAQs);
router.post('/faqs', requirePermission('chat.create'), verifyCsrfToken, adminChatController.createFAQ);
router.put('/faqs/:id', requirePermission('chat.edit'), verifyCsrfToken, adminChatController.updateFAQ);
router.delete('/faqs/:id', requirePermission('chat.delete'), verifyCsrfToken, adminChatController.deleteFAQ);

// Chat Settings
router.get('/settings', requirePermission('chat.view'), adminChatController.getSettings);
router.put('/settings', requirePermission('chat.edit'), verifyCsrfToken, adminChatController.updateSettings);

module.exports = router;
