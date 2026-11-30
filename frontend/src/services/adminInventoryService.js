import api from './api';

const adminInventoryService = {
  async getInventory(params, signal) {
    const res = await api.get('/admin/inventory', { params, signal });
    return res.data;
  },

  async adjustStock(data, csrfToken) {
    const res = await api.patch('/admin/inventory/adjust', data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async getInventoryHistory(params, signal) {
    const res = await api.get('/admin/inventory/history', { params, signal });
    return res.data;
  }
};

export default adminInventoryService;
