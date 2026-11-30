import api from './api';

const adminUploadService = {
  /**
   * Upload single or multiple images
   * @param {FormData} formData
   * @param {string} csrfToken
   * @param {string} type ('products' | 'categories' | 'banners')
   */
  async uploadImages(formData, csrfToken, type = 'products') {
    const res = await api.post(`/admin/upload?type=${encodeURIComponent(type)}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'x-csrf-token': csrfToken
      }
    });
    return res.data;
  }
};

export default adminUploadService;
