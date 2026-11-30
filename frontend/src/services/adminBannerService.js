import api from './api';

const adminBannerService = {
  async getBanners(signal) {
    const res = await api.get('/admin/banners', { signal });
    return res.data;
  },

  async createBanner(data, csrfToken) {
    const res = await api.post('/admin/banners', data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async updateBanner(id, data, csrfToken) {
    const res = await api.patch(`/admin/banners/${id}`, data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  async deleteBanner(id, csrfToken) {
    const res = await api.delete(`/admin/banners/${id}`, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  }
};

export default adminBannerService;
