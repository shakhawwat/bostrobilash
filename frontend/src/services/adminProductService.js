import api from './api';

const adminProductService = {
  async getProducts(params, signal) {
    const res = await api.get('/admin/products', { params, signal });
    return res.data;
  },

  async getProductById(id, signal) {
    const res = await api.get(`/admin/products/${id}`, { signal });
    return res.data;
  },

  async createProduct(data, csrfToken) {
    const res = await api.post('/admin/products', data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async updateProduct(id, data, csrfToken) {
    const res = await api.patch(`/admin/products/${id}`, data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async updateProductStatus(id, status, csrfToken) {
    const res = await api.patch(`/admin/products/${id}/status`, { status }, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async duplicateProduct(id, csrfToken) {
    const res = await api.post(`/admin/products/${id}/duplicate`, {}, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async archiveProduct(id, csrfToken) {
    const res = await api.post(`/admin/products/${id}/archive`, {}, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async restoreProduct(id, csrfToken) {
    const res = await api.post(`/admin/products/${id}/restore`, {}, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async deleteProduct(id, csrfToken) {
    const res = await api.delete(`/admin/products/${id}`, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  }
};

export default adminProductService;
