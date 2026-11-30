import api from './api';
import adminAuthService from './adminAuthService';

const adminDeliveryService = {
  async getDeliveryZones(signal) {
    const res = await api.get('/admin/delivery-zones', { signal });
    return res.data;
  },

  async createDeliveryZone(data) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.post('/admin/delivery-zones', data, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  },

  async updateDeliveryZone(id, data) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.patch(`/admin/delivery-zones/${id}`, data, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  },

  async deleteDeliveryZone(id) {
    const csrf = await adminAuthService.getCsrfToken();
    const res = await api.delete(`/admin/delivery-zones/${id}`, {
      headers: { 'x-csrf-token': csrf.csrfToken }
    });
    return res.data;
  }
};

export default adminDeliveryService;
