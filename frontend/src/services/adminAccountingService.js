import api from './api';
import adminAuthService from './adminAuthService';

const adminAccountingService = {
  // Accounts Overview
  getOverview: async () => {
    const res = await api.get('/admin/accounting/overview');
    return res.data;
  },

  // Financial Accounts
  getFinancialAccounts: async () => {
    const res = await api.get('/admin/accounting/financial-accounts');
    return res.data;
  },
  createFinancialAccount: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/financial-accounts', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },
  transferFunds: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/financial-accounts/transfer', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Expenses & Categories
  getExpenseCategories: async () => {
    const res = await api.get('/admin/accounting/expenses/categories');
    return res.data;
  },
  createExpenseCategory: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/expenses/categories', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },
  getExpenses: async (params) => {
    const res = await api.get('/admin/accounting/expenses', { params });
    return res.data;
  },
  createExpense: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/expenses', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Suppliers & Purchases
  getSuppliers: async () => {
    const res = await api.get('/admin/accounting/suppliers');
    return res.data;
  },
  createSupplier: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/suppliers', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },
  getPurchases: async () => {
    const res = await api.get('/admin/accounting/purchases');
    return res.data;
  },
  createPurchase: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/purchases', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // COD Courier Settlements
  getCODSettlements: async () => {
    const res = await api.get('/admin/accounting/cod-settlements');
    return res.data;
  },
  createCODSettlement: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/cod-settlements', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Cashbook & P&L
  getCashbook: async (params) => {
    const res = await api.get('/admin/accounting/cashbook', { params });
    return res.data;
  },
  getProfitLoss: async (params) => {
    const res = await api.get('/admin/accounting/profit-loss', { params });
    return res.data;
  },
  getProductProfitability: async () => {
    const res = await api.get('/admin/accounting/product-profitability');
    return res.data;
  },
  recordEquity: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/equity', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Coupons
  getCoupons: async () => {
    const res = await api.get('/admin/accounting/coupons');
    return res.data;
  },
  createCoupon: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/accounting/coupons', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },
  deleteCoupon: async (id) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.delete(`/admin/accounting/coupons/${id}`, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Reviews
  getReviews: async () => {
    const res = await api.get('/admin/accounting/reviews');
    return res.data;
  },
  updateReviewStatus: async (id, status) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/accounting/reviews/${id}`, { status }, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },
  deleteReview: async (id) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.delete(`/admin/accounting/reviews/${id}`, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Pages
  getPages: async () => {
    const res = await api.get('/admin/accounting/pages');
    return res.data;
  },
  updatePage: async (slug, data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.put(`/admin/accounting/pages/${slug}`, data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Contact Messages
  getContactMessages: async () => {
    const res = await api.get('/admin/accounting/contact-messages');
    return res.data;
  },
  updateContactMessageStatus: async (id, data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/accounting/contact-messages/${id}`, data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  }
};

export default adminAccountingService;
