const express = require('express');
const router = express.Router();

const adminAccountingController = require('../controllers/adminAccountingController');
const adminBusinessController = require('../controllers/adminBusinessController');
const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');

// Accounts Overview & KPI (Requires bank.view or reports.read)
router.get('/overview', requireAdminAuth, requirePermission('bank.view'), adminAccountingController.getAccountsOverview);

// Financial Accounts
router.get('/financial-accounts', requireAdminAuth, requirePermission('bank.view'), adminAccountingController.getFinancialAccounts);
router.post('/financial-accounts', requireAdminAuth, requirePermission('bank.create'), verifyCsrfToken, adminAccountingController.createFinancialAccount);
router.post('/financial-accounts/transfer', requireAdminAuth, requirePermission('bank.edit'), verifyCsrfToken, adminAccountingController.transferFunds);

// Expenses & Categories
router.get('/expenses/categories', requireAdminAuth, requirePermission('expenses.view'), adminAccountingController.getExpenseCategories);
router.post('/expenses/categories', requireAdminAuth, requirePermission('expenses.create'), verifyCsrfToken, adminAccountingController.createExpenseCategory);
router.get('/expenses', requireAdminAuth, requirePermission('expenses.view'), adminAccountingController.getExpenses);
router.post('/expenses', requireAdminAuth, requirePermission('expenses.create'), verifyCsrfToken, adminAccountingController.createExpense);

// Suppliers & Purchases
router.get('/suppliers', requireAdminAuth, requirePermission('suppliers.view'), adminAccountingController.getSuppliers);
router.post('/suppliers', requireAdminAuth, requirePermission('suppliers.create'), verifyCsrfToken, adminAccountingController.createSupplier);
router.get('/purchases', requireAdminAuth, requirePermission('purchases.view'), adminAccountingController.getPurchases);
router.post('/purchases', requireAdminAuth, requirePermission('purchases.create'), verifyCsrfToken, adminAccountingController.createPurchase);

// Courier COD Settlements
router.get('/cod-settlements', requireAdminAuth, requirePermission('cod.view'), adminAccountingController.getCODSettlements);
router.post('/cod-settlements', requireAdminAuth, requirePermission('finance.cod.settle'), verifyCsrfToken, adminAccountingController.createCODSettlement);

// Cashbook
router.get('/cashbook', requireAdminAuth, requirePermission('cashbook.view'), adminAccountingController.getCashbook);

// Profit & Loss and Product Profitability
router.get('/profit-loss', requireAdminAuth, requirePermission('pl_report.view'), adminAccountingController.getProfitLoss);
router.get('/product-profitability', requireAdminAuth, requirePermission('pl_report.view'), adminAccountingController.getProductProfitability);

// Owner Capital & Withdrawals (Requires Super Admin or bank.edit + finance.transaction.reverse)
router.post('/equity', requireAdminAuth, requirePermission('bank.edit'), verifyCsrfToken, adminAccountingController.recordCapitalOrWithdrawal);

// Coupons
router.get('/coupons', requireAdminAuth, requirePermission('coupons.view'), adminBusinessController.getCoupons);
router.post('/coupons', requireAdminAuth, requirePermission('coupons.create'), verifyCsrfToken, adminBusinessController.createCoupon);
router.delete('/coupons/:id', requireAdminAuth, requirePermission('coupons.delete'), verifyCsrfToken, adminBusinessController.deleteCoupon);

// Reviews
router.get('/reviews', requireAdminAuth, requirePermission('reviews.view'), adminBusinessController.getReviews);
router.patch('/reviews/:id', requireAdminAuth, requirePermission('reviews.edit'), verifyCsrfToken, adminBusinessController.updateReviewStatus);
router.delete('/reviews/:id', requireAdminAuth, requirePermission('reviews.delete'), verifyCsrfToken, adminBusinessController.deleteReview);

// Custom Pages
router.get('/pages', requireAdminAuth, requirePermission('pages.view'), adminBusinessController.getPages);
router.put('/pages/:slug', requireAdminAuth, requirePermission('pages.edit'), verifyCsrfToken, adminBusinessController.updatePage);

// Contact Messages
router.get('/contact-messages', requireAdminAuth, requirePermission('messages.view'), adminBusinessController.getContactMessages);
router.patch('/contact-messages/:id', requireAdminAuth, requirePermission('messages.edit'), verifyCsrfToken, adminBusinessController.updateContactMessageStatus);

module.exports = router;
