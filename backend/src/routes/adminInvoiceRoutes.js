const express = require('express');
const router = express.Router();
const adminInvoiceController = require('../controllers/adminInvoiceController');
const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');

// Public customer memo access using secure accessToken handled by orderMemoController.
// Admin invoice print preview:
router.get('/:id/print', requireAdminAuth, requirePermission('invoices.view'), adminInvoiceController.getInvoicePrintHtml);

// Autocomplete and helpers (Accessible to anyone who can view or create invoices/orders)
router.get('/customers', requireAdminAuth, requirePermission('invoices.view'), adminInvoiceController.searchCustomers);
router.get('/products', requireAdminAuth, requirePermission('invoices.view'), adminInvoiceController.searchProducts);
router.get('/channel-report', requireAdminAuth, requirePermission('sales_report.view'), adminInvoiceController.getChannelReport);

// Core Invoice CRUD & actions
router.get('/', requireAdminAuth, requirePermission('invoices.view'), adminInvoiceController.getInvoices);
router.get('/:id', requireAdminAuth, requirePermission('invoices.view'), adminInvoiceController.getInvoiceById);
router.post('/', requireAdminAuth, requirePermission('invoices.create'), verifyCsrfToken, adminInvoiceController.createInvoice);
router.post('/:id/payments', requireAdminAuth, requirePermission('invoices.edit'), verifyCsrfToken, adminInvoiceController.recordPayment);
router.post('/:id/fulfill', requireAdminAuth, requirePermission('invoices.edit'), verifyCsrfToken, adminInvoiceController.fulfillInvoice);
router.post('/:id/cancel', requireAdminAuth, requirePermission('orders.cancel'), verifyCsrfToken, adminInvoiceController.cancelInvoice);

module.exports = router;
