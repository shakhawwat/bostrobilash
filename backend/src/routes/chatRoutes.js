const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const rateLimit = require('express-rate-limit');

// Rate limiting for public message posting: 30 requests per minute per IP
const chatPostLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many messages sent. Please wait a moment before sending again.',
  },
});

// Rate limiting for polling messages: 120 requests per minute per IP
const chatPollLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Rate limit exceeded. Please reduce polling frequency.',
  },
});

// Disable caching for all chat endpoints (private customer messages)
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
  next();
});

router.get('/config', chatController.getConfig);
router.post('/session', chatController.initSession);
router.get('/messages', chatPollLimiter, chatController.getMessages);
router.post('/messages', chatPostLimiter, chatController.postMessage);
router.post('/handover', chatPostLimiter, chatController.requestHandover);
router.post('/read', chatController.markRead);

module.exports = router;
