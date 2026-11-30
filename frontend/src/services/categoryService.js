import api from './api';

export const categoryService = {
  /**
   * Fetches all active categories.
   * @param {AbortSignal} [signal]
   */
  async getCategories(signal) {
    const response = await api.get('/categories', {
      signal
    });
    return response.data;
  },

  /**
   * Fetches category details by slug.
   * @param {string} slug
   * @param {AbortSignal} [signal]
   */
  async getCategoryBySlug(slug, signal) {
    const response = await api.get(`/categories/${encodeURIComponent(slug)}`, {
      signal
    });
    return response.data;
  }
};

export default categoryService;
