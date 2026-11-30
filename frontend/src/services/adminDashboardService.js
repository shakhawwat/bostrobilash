import api from './api';

const adminDashboardService = {
  /**
   * Fetch Real Database Statistics for Admin Dashboard
   * GET /api/v1/admin/dashboard
   */
  async getDashboardStats(signal) {
    const res = await api.get('/admin/dashboard', { signal });
    return res.data;
  }
};

export default adminDashboardService;
