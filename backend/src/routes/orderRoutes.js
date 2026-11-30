const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const orderController = require('../controllers/orderController');
const orderMemoController = require('../controllers/orderMemoController');

// Rate limiting for order creation
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'অতিরিক্ত অনুরোধ করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Strict Rate Limiting for Public Order Tracking (max 15 requests per 15 minutes per IP)
const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: {
    success: false,
    message: 'অতিরিক্ত ট্র্যাকিং অনুরোধ করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।'
  },
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/', orderLimiter, orderController.createOrder);
router.post('/track', trackLimiter, orderController.trackOrder);
router.get('/:orderNumber/memo', trackLimiter, orderMemoController.getCustomerOrderMemo);
router.get('/:orderNumber', orderController.getOrderByOrderNumber);

module.exports = router;
