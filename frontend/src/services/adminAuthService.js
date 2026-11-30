import api from './api';

export const adminAuthService = {
  /**
   * Fetches CSRF token
   */
  async getCsrfToken() {
    const res = await api.get('/admin/auth/csrf');
    return res.data;
  },

  /**
   * Admin Login
   */
  async login(email, password, csrfToken) {
    const res = await api.post(
      '/admin/auth/login',
      { email, password },
      { headers: { 'x-csrf-token': csrfToken } }
    );
    return res.data;
  },

  /**
   * Restores session of current admin
   */
  async getMe() {
    const res = await api.get('/admin/auth/me');
    return res.data;
  },

  /**
   * Admin Logout
   */
  async logout(csrfToken) {
    const res = await api.post(
      '/admin/auth/logout',
      {},
      { headers: { 'x-csrf-token': csrfToken } }
    );
    return res.data;
  },

  /**
   * Changes Admin Password
   */
  async changePassword(currentPassword, newPassword, csrfToken) {
    const res = await api.post(
      '/admin/auth/change-password',
      { currentPassword, newPassword },
      { headers: { 'x-csrf-token': csrfToken } }
    );
    return res.data;
  },

  /**
   * Simple status check
   */
  async getStatus() {
    const res = await api.get('/admin/status');
    return res.data;
  }
};

export default adminAuthService;
