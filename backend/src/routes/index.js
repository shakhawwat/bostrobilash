const express = require('express');
const router = express.Router();

const productRoutes = require('./productRoutes');
const categoryRoutes = require('./categoryRoutes');
const bannerRoutes = require('./bannerRoutes');
const settingsRoutes = require('./settingsRoutes');
const homeRoutes = require('./homeRoutes');
const adminAuthRoutes = require('./adminAuthRoutes');
const adminRbacRoutes = require('./adminRbacRoutes');
const adminChatRoutes = require('./adminChatRoutes');
const adminAccountingRoutes = require('./adminAccountingRoutes');
const adminInvoiceRoutes = require('./adminInvoiceRoutes');
const adminCourierRoutes = require('./adminCourierRoutes');
const cartRoutes = require('./cartRoutes');
const deliveryZoneRoutes = require('./deliveryZoneRoutes');
const orderRoutes = require('./orderRoutes');
const chatRoutes = require('./chatRoutes');
const trackingRoutes = require('./trackingRoutes');

router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/banners', bannerRoutes);
router.use('/settings', settingsRoutes);
router.use('/home', homeRoutes);
router.use('/admin', adminAuthRoutes);
router.use('/admin/rbac', adminRbacRoutes);
router.use('/admin/chat', adminChatRoutes);
router.use('/admin/accounting', adminAccountingRoutes);
router.use('/admin/invoices', adminInvoiceRoutes);
router.use('/admin/couriers', adminCourierRoutes);
router.use('/cart', cartRoutes);
router.use('/delivery-zones', deliveryZoneRoutes);
router.use('/orders', orderRoutes);
router.use('/chat', chatRoutes);
router.use('/tracking', trackingRoutes);

module.exports = router;
