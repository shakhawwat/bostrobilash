const express = require('express');
const router = express.Router();
const adminTrackingController = require('../controllers/adminTrackingController');
const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');

// Public endpoints for storefront pixel initialization and browser event logs
router.get('/public', adminTrackingController.getPublicTrackingConfig);
router.post('/log-event', adminTrackingController.logBrowserEvent);

// Protected Admin Tracking Management Endpoints
router.get(
  '/admin/settings',
  requireAdminAuth,
  requirePermission('marketing.tracking.read'),
  adminTrackingController.getAdminTrackingSettings
);

router.put(
  '/admin/settings',
  requireAdminAuth,
  requirePermission('marketing.tracking.update'),
  verifyCsrfToken,
  adminTrackingController.updateAdminTrackingSettings
);

router.post(
  '/admin/test-connection',
  requireAdminAuth,
  requirePermission('marketing.tracking.test'),
  verifyCsrfToken,
  adminTrackingController.testCapiConnectionEndpoint
);

router.get(
  '/admin/stats',
  requireAdminAuth,
  requirePermission('marketing.tracking.read'),
  adminTrackingController.getTrackingStats
);

router.get(
  '/admin/logs',
  requireAdminAuth,
  requirePermission('marketing.tracking.logs.read'),
  adminTrackingController.getTrackingEventLogs
);

module.exports = router;
