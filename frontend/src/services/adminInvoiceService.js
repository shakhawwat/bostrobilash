import api from './api';
import adminAuthService from './adminAuthService';

const adminInvoiceService = {
  // Search customers for autocomplete
  searchCustomers: async (query) => {
    const res = await api.get('/admin/invoices/customers', { params: { query } });
    return res.data;
  },

  // Search products and variants
  searchProducts: async (search) => {
    const res = await api.get('/admin/invoices/products', { params: { search } });
    return res.data;
  },

  // Get invoices list with filters
  getInvoices: async (params) => {
    const res = await api.get('/admin/invoices', { params });
    return res.data;
  },

  // Get single invoice
  getInvoiceById: async (id) => {
    const res = await api.get(`/admin/invoices/${id}`);
    return res.data;
  },

  // Create manual invoice
  createInvoice: async (data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/invoices', data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Record payment against invoice
  recordPayment: async (id, data) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post(`/admin/invoices/${id}/payments`, data, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Fulfill invoice (deduct stock and deliver)
  fulfillInvoice: async (id) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post(`/admin/invoices/${id}/fulfill`, {}, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Cancel invoice (restore stock)
  cancelInvoice: async (id) => {
    const csrfToken = await adminAuthService.getCsrfToken();
    const res = await api.post(`/admin/invoices/${id}/cancel`, {}, {
      headers: { 'X-CSRF-Token': csrfToken }
    });
    return res.data;
  },

  // Get multichannel sales report
  getChannelReport: async (params) => {
    const res = await api.get('/admin/invoices/channel-report', { params });
    return res.data;
  }
};

export default adminInvoiceService;
