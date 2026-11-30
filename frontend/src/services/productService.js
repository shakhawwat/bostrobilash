import api from './api';

export const productService = {
  /**
   * Fetches paginated & filtered products.
   * @param {Object} params - Query params (page, limit, category, search, minPrice, maxPrice, size, color, sort, etc.)
   * @param {AbortSignal} [signal] - Optional abort signal for cancellation
   */
  async getProducts(params = {}, signal) {
    const response = await api.get('/products', {
      params,
      signal
    });
    return response.data;
  },

  /**
   * Fetches product details by slug.
   * @param {string} slug 
   * @param {AbortSignal} [signal]
   */
  async getProductBySlug(slug, signal) {
    const response = await api.get(`/products/${encodeURIComponent(slug)}`, {
      signal
    });
    return response.data;
  }
};

export default productService;
