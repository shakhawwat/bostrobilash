import api from './api';

export const homeService = {
  /**
   * Fetches aggregated home page payload.
   * @param {AbortSignal} [signal]
   */
  async getHomeData(signal) {
    const response = await api.get('/home', {
      signal
    });
    return response.data;
  },

  /**
   * Fetches active banners.
   * @param {AbortSignal} [signal]
   */
  async getBanners(signal) {
    const response = await api.get('/banners', {
      signal
    });
    return response.data;
  },

  /**
   * Fetches public store settings.
   * @param {AbortSignal} [signal]
   */
  async getPublicSettings(signal) {
    const response = await api.get('/settings/public', {
      signal
    });
    return response.data;
  }
};

export default homeService;
