import api from './api';

const adminCategoryService = {
  async getCategories(params, signal) {
    const res = await api.get('/admin/categories', { params, signal });
    return res.data;
  },

  async createCategory(data, csrfToken) {
    const res = await api.post('/admin/categories', data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async updateCategory(id, data, csrfToken) {
    const res = await api.patch(`/admin/categories/${id}`, data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async deleteCategory(id, csrfToken) {
    const res = await api.delete(`/admin/categories/${id}`, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  }
};

export default adminCategoryService;
