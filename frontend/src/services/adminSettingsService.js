import api from './api';

const adminSettingsService = {
  /**
   * Fetch Store Settings
   * GET /api/v1/admin/settings
   */
  async getSettings(signal) {
    const res = await api.get('/admin/settings', { signal });
    return res.data;
  },

  /**
   * Update Store Settings
   * PATCH /api/v1/admin/settings
   */
  async updateSettings(data, csrfToken) {
    const res = await api.patch('/admin/settings', data, {
      headers: {
        'x-csrf-token': csrfToken
      }
    });
    return res.data;
  }
};

export default adminSettingsService;
