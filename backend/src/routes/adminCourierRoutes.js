/**
 * Bostrobilash (বস্ত্রবিলাস) — Admin Courier Routes
 */

const express = require('express');
const router = express.Router();
const adminCourierController = require('../controllers/adminCourierController');
const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');

// All routes require authenticated admin access
router.use(requireAdminAuth);

// Provider registry & dashboard stats (view permission)
router.get('/providers', requirePermission('delivery.view'), adminCourierController.getProviders);
router.get('/stats', requirePermission('delivery.view'), adminCourierController.getDashboardStats);
router.get('/integrations', requirePermission('delivery.view'), adminCourierController.getIntegrations);
router.get('/shipments', requirePermission('delivery.view'), adminCourierController.getShipments);
router.get('/activity-logs', requirePermission('delivery.view'), adminCourierController.getActivityLogs);
router.get('/pathao-meta', requirePermission('delivery.view'), adminCourierController.getPathaoMetadata);

// Connection test (no side effects)
router.post('/test-connection', requirePermission('delivery.edit'), verifyCsrfToken, adminCourierController.testConnection);
router.post('/integrations/:id/test', requirePermission('delivery.edit'), verifyCsrfToken, adminCourierController.testSavedIntegration);

// Integration management (create, update, disconnect)
router.post('/integrations', requirePermission('delivery.create'), verifyCsrfToken, adminCourierController.createIntegration);
router.put('/integrations/:id', requirePermission('delivery.edit'), verifyCsrfToken, adminCourierController.updateIntegration);
router.delete('/integrations/:id', requirePermission('delivery.delete'), verifyCsrfToken, adminCourierController.disconnectIntegration);

// Shipments & Order Dispatch
router.post('/dispatch', requirePermission('orders.edit'), verifyCsrfToken, adminCourierController.dispatchOrder);
router.post('/bulk-dispatch', requirePermission('orders.edit'), verifyCsrfToken, adminCourierController.bulkDispatch);
router.post('/reconcile', requirePermission('orders.edit'), verifyCsrfToken, adminCourierController.reconcileDispatch);
router.post('/shipments/:id/sync', requirePermission('delivery.edit'), verifyCsrfToken, adminCourierController.syncShipment);

module.exports = router;
