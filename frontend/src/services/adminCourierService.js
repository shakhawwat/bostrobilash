/**
 * Bostrobilash (বস্ত্রবিলাস) — Admin Courier Service
 * Client for courier integration APIs, test connections, order dispatch, and tracking.
 */

import api from './api';
import adminAuthService from './adminAuthService';

async function getAuthHeader() {
  const token = await adminAuthService.getCsrfToken();
  return { 'X-CSRF-Token': token };
}

const adminCourierService = {
  getProviders: async () => {
    const res = await api.get('/admin/couriers/providers');
    return res.data;
  },

  getStats: async () => {
    const res = await api.get('/admin/couriers/stats');
    return res.data;
  },

  getIntegrations: async () => {
    const res = await api.get('/admin/couriers/integrations');
    return res.data;
  },

  createIntegration: async (data) => {
    const headers = await getAuthHeader();
    const res = await api.post('/admin/couriers/integrations', data, { headers });
    return res.data;
  },

  updateIntegration: async (id, data) => {
    const headers = await getAuthHeader();
    const res = await api.put(`/admin/couriers/integrations/${id}`, data, { headers });
    return res.data;
  },

  disconnectIntegration: async (id) => {
    const headers = await getAuthHeader();
    const res = await api.delete(`/admin/couriers/integrations/${id}`, { headers });
    return res.data;
  },

  testConnection: async (data) => {
    const headers = await getAuthHeader();
    const res = await api.post('/admin/couriers/test-connection', data, { headers });
    return res.data;
  },

  testSavedIntegration: async (id) => {
    const headers = await getAuthHeader();
    const res = await api.post(`/admin/couriers/integrations/${id}/test`, {}, { headers });
    return res.data;
  },

  getShipments: async (params = {}) => {
    const res = await api.get('/admin/couriers/shipments', { params });
    return res.data;
  },

  syncShipment: async (id) => {
    const headers = await getAuthHeader();
    const res = await api.post(`/admin/couriers/shipments/${id}/sync`, {}, { headers });
    return res.data;
  },

  dispatchOrder: async (data) => {
    const headers = await getAuthHeader();
    const res = await api.post('/admin/couriers/dispatch', data, { headers });
    return res.data;
  },

  bulkDispatch: async (data) => {
    const headers = await getAuthHeader();
    const res = await api.post('/admin/couriers/bulk-dispatch', data, { headers });
    return res.data;
  },

  reconcileDispatch: async (data) => {
    const headers = await getAuthHeader();
    const res = await api.post('/admin/couriers/reconcile', data, { headers });
    return res.data;
  },

  getActivityLogs: async (params = {}) => {
    const res = await api.get('/admin/couriers/activity-logs', { params });
    return res.data;
  },

  getPathaoMetadata: async (params = {}) => {
    const res = await api.get('/admin/couriers/pathao-meta', { params });
    return res.data;
  }
};

export default adminCourierService;
