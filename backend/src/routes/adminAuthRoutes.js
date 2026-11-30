const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const adminAuthController = require('../controllers/adminAuthController');
const adminDashboardController = require('../controllers/adminDashboardController');
const adminSettingsController = require('../controllers/adminSettingsController');
const adminProductController = require('../controllers/adminProductController');
const adminCategoryController = require('../controllers/adminCategoryController');
const adminInventoryController = require('../controllers/adminInventoryController');
const adminBannerController = require('../controllers/adminBannerController');
const adminUploadController = require('../controllers/adminUploadController');
const adminOrderController = require('../controllers/adminOrderController');
const adminCustomerController = require('../controllers/adminCustomerController');
const deliveryZoneController = require('../controllers/deliveryZoneController');

const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

// Login Rate Limiter: max 10 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.'
  }
});

// CSRF Token retrieval
router.get('/auth/csrf', adminAuthController.getCsrfToken);

// Admin Login (Rate-limited, CSRF-verified)
router.post('/auth/login', loginLimiter, verifyCsrfToken, adminAuthController.login);

// Current Admin Identity
router.get('/auth/me', requireAdminAuth, adminAuthController.getMe);

// Admin Logout
router.post('/auth/logout', requireAdminAuth, verifyCsrfToken, adminAuthController.logout);

// Change Password (available to any authenticated admin for their own account)
router.post('/auth/change-password', requireAdminAuth, verifyCsrfToken, adminAuthController.changePassword);

// Status check (available at /api/v1/admin/status and /api/v1/admin/auth/status)
router.get('/status', adminAuthController.getStatus);
router.get('/auth/status', adminAuthController.getStatus);

// Dashboard Statistics (Requires dashboard.view)
router.get('/dashboard', requireAdminAuth, requirePermission('dashboard.view'), adminDashboardController.getDashboardStats);

// Settings Management
router.get('/settings', requireAdminAuth, requirePermission('settings.view'), adminSettingsController.getSettings);
router.patch('/settings', requireAdminAuth, requirePermission('settings.edit'), verifyCsrfToken, adminSettingsController.updateSettings);

// Image Upload API (Requires products.create, products.edit, or banners.create)
router.post('/upload', requireAdminAuth, verifyCsrfToken, upload.array('images', 10), adminUploadController.handleUpload);

// Category Management APIs
router.get('/categories', requireAdminAuth, requirePermission('categories.view'), adminCategoryController.getCategories);
router.post('/categories', requireAdminAuth, requirePermission('categories.create'), verifyCsrfToken, adminCategoryController.createCategory);
router.patch('/categories/:id', requireAdminAuth, requirePermission('categories.edit'), verifyCsrfToken, adminCategoryController.updateCategory);
router.delete('/categories/:id', requireAdminAuth, requirePermission('categories.delete'), verifyCsrfToken, adminCategoryController.deleteCategory);

// Product Management APIs
router.get('/products', requireAdminAuth, requirePermission('products.view'), adminProductController.getProducts);
router.get('/products/:id', requireAdminAuth, requirePermission('products.view'), adminProductController.getProductById);
router.post('/products', requireAdminAuth, requirePermission('products.create'), verifyCsrfToken, adminProductController.createProduct);
router.patch('/products/:id', requireAdminAuth, requirePermission('products.edit'), verifyCsrfToken, adminProductController.updateProduct);
router.patch('/products/:id/status', requireAdminAuth, requirePermission('products.edit'), verifyCsrfToken, adminProductController.updateProductStatus);
router.post('/products/:id/archive', requireAdminAuth, requirePermission('products.edit'), verifyCsrfToken, adminProductController.archiveProduct);
router.post('/products/:id/restore', requireAdminAuth, requirePermission('products.edit'), verifyCsrfToken, adminProductController.restoreProduct);
router.post('/products/:id/duplicate', requireAdminAuth, requirePermission('products.create'), verifyCsrfToken, adminProductController.duplicateProduct);
router.delete('/products/:id', requireAdminAuth, requirePermission('products.delete'), verifyCsrfToken, adminProductController.deleteProduct);

// Inventory Management APIs
router.get('/inventory', requireAdminAuth, requirePermission('inventory.view'), adminInventoryController.getInventory);
router.patch('/inventory/adjust', requireAdminAuth, requirePermission('inventory.adjust'), verifyCsrfToken, adminInventoryController.adjustStock);
router.get('/inventory/history', requireAdminAuth, requirePermission('inventory.view'), adminInventoryController.getInventoryHistory);

// Banner Management APIs
router.get('/banners', requireAdminAuth, requirePermission('banners.view'), adminBannerController.getBanners);
router.post('/banners', requireAdminAuth, requirePermission('banners.create'), verifyCsrfToken, adminBannerController.createBanner);
router.patch('/banners/:id', requireAdminAuth, requirePermission('banners.edit'), verifyCsrfToken, adminBannerController.updateBanner);
router.delete('/banners/:id', requireAdminAuth, requirePermission('banners.delete'), verifyCsrfToken, adminBannerController.deleteBanner);

// Order Management APIs
router.get('/orders', requireAdminAuth, requirePermission('orders.view'), adminOrderController.getOrders);
router.get('/orders/export', requireAdminAuth, requirePermission('orders.view', 'reports.export'), adminOrderController.exportOrdersCsv);
router.get('/orders/:id/invoice', requireAdminAuth, requirePermission('orders.view'), adminOrderController.getOrderInvoice);
router.get('/orders/:id', requireAdminAuth, requirePermission('orders.view'), adminOrderController.getOrderById);
router.patch('/orders/:id/status', requireAdminAuth, requirePermission('orders.edit'), verifyCsrfToken, adminOrderController.updateOrderStatus);
router.patch('/orders/:id/courier', requireAdminAuth, requirePermission('tracking.edit'), verifyCsrfToken, adminOrderController.updateCourierDetails);
router.patch('/orders/:id/notes', requireAdminAuth, requirePermission('orders.edit'), verifyCsrfToken, adminOrderController.addAdminNote);
router.patch('/orders/:id/payment', requireAdminAuth, requirePermission('orders.edit'), verifyCsrfToken, adminOrderController.updatePaymentStatus);
router.post('/orders/:id/cancel', requireAdminAuth, requirePermission('orders.cancel'), verifyCsrfToken, adminOrderController.cancelOrder);

// Customer Records APIs
router.get('/customers', requireAdminAuth, requirePermission('customers.view'), adminCustomerController.getCustomers);
router.get('/customers/:phone/orders', requireAdminAuth, requirePermission('customers.view'), adminCustomerController.getCustomerOrders);

// Delivery Zones Management APIs
router.get('/delivery-zones', requireAdminAuth, requirePermission('delivery.view'), deliveryZoneController.getAllDeliveryZones);
router.post('/delivery-zones', requireAdminAuth, requirePermission('delivery.create'), verifyCsrfToken, deliveryZoneController.createDeliveryZone);
router.patch('/delivery-zones/:id', requireAdminAuth, requirePermission('delivery.edit'), verifyCsrfToken, deliveryZoneController.updateDeliveryZone);
router.delete('/delivery-zones/:id', requireAdminAuth, requirePermission('delivery.delete'), verifyCsrfToken, deliveryZoneController.deleteDeliveryZone);

module.exports = router;
