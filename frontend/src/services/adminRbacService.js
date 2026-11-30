import api from './api';

export const adminRbacService = {
  /**
   * Get all registered modules and permission keys
   */
  async getPermissions() {
    const res = await api.get('/admin/rbac/permissions');
    return res.data;
  },

  /**
   * List all roles
   */
  async getRoles() {
    const res = await api.get('/admin/rbac/roles');
    return res.data;
  },

  /**
   * Create role
   */
  async createRole(data, csrfToken) {
    const res = await api.post('/admin/rbac/roles', data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Update role
   */
  async updateRole(id, data, csrfToken) {
    const res = await api.put(`/admin/rbac/roles/${id}`, data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Delete role
   */
  async deleteRole(id, csrfToken) {
    const res = await api.delete(`/admin/rbac/roles/${id}`, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Duplicate role
   */
  async duplicateRole(id, csrfToken) {
    const res = await api.post(`/admin/rbac/roles/${id}/duplicate`, {}, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Get team members
   */
  async getUsers(params = {}) {
    const res = await api.get('/admin/rbac/users', { params });
    return res.data;
  },

  /**
   * Create team member
   */
  async createUser(data, csrfToken) {
    const res = await api.post('/admin/rbac/users', data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Update team member
   */
  async updateUser(id, data, csrfToken) {
    const res = await api.put(`/admin/rbac/users/${id}`, data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Toggle user active status
   */
  async toggleUserStatus(id, isActive, csrfToken) {
    const res = await api.patch(`/admin/rbac/users/${id}/status`, { isActive }, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Reset team member password
   */
  async resetUserPassword(id, data, csrfToken) {
    const res = await api.post(`/admin/rbac/users/${id}/reset-password`, data, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Revoke team member sessions
   */
  async revokeUserSessions(id, csrfToken) {
    const res = await api.post(`/admin/rbac/users/${id}/revoke-sessions`, {}, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Delete team member
   */
  async deleteUser(id, csrfToken) {
    const res = await api.delete(`/admin/rbac/users/${id}`, {
      headers: { 'x-csrf-token': csrfToken }
    });
    return res.data;
  },

  /**
   * Get activity history audit logs
   */
  async getActivityLogs(params = {}) {
    const res = await api.get('/admin/rbac/activity', { params });
    return res.data;
  }
};

export default adminRbacService;
