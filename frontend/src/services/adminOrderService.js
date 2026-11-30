import api from './api';
import adminAuthService from './adminAuthService';

const adminOrderService = {
  async getOrders(params, signal) {
    const res = await api.get('/admin/orders', { params, signal });
    return res.data;
  },

  async getOrderById(id, signal) {
    const res = await api.get(`/admin/orders/${id}`, { signal });
    return res.data;
  },

  async updateOrderStatus(id, data) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/orders/${id}/status`, data, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  },

  async updatePaymentStatus(id, data) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/orders/${id}/payment`, data, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  },

  async addAdminNote(id, note) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/orders/${id}/notes`, { note }, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  },

  async updateCourierDetails(id, data) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/orders/${id}/courier`, data, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  },

  async cancelOrder(id, reason) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.post(`/admin/orders/${id}/cancel`, { reason }, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  }
};

export default adminOrderService;
