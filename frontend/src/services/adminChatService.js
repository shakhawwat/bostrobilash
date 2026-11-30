import api from './api';
import { adminAuthService } from './adminAuthService';

const CHAT_BASE = '/admin/chat';

export const adminChatService = {
  // Helper to get CSRF headers
  async getAuthHeaders() {
    try {
      const csrf = await adminAuthService.getCsrfToken();
      return {
        'x-csrf-token': csrf.csrfToken,
      };
    } catch (e) {
      return {};
    }
  },

  // Get conversations
  async getConversations(status = 'all', search = '', page = 1, limit = 20, signal = null) {
    const res = await api.get(`${CHAT_BASE}/conversations`, {
      params: { status, search, page, limit, _t: Date.now() },
      signal,
    });
    return res.data;
  },

  // Get conversation messages
  async getMessages(conversationId, since = null, signal = null) {
    const params = { _t: Date.now() };
    if (since) params.since = since;
    const res = await api.get(`${CHAT_BASE}/conversations/${conversationId}/messages`, {
      params,
      signal,
    });
    return res.data;
  },

  // Send admin reply
  async replyMessage(conversationId, text, clientMessageId = null) {
    const headers = await this.getAuthHeaders();
    const res = await api.post(
      `${CHAT_BASE}/conversations/${conversationId}/reply`,
      { text, clientMessageId },
      { headers }
    );
    return res.data;
  },

  // Update status (resolved, active, waiting)
  async updateStatus(conversationId, status, mode = null) {
    const headers = await this.getAuthHeaders();
    const res = await api.patch(
      `${CHAT_BASE}/conversations/${conversationId}/status`,
      { status, mode },
      { headers }
    );
    return res.data;
  },

  // Mark conversation read
  async markRead(conversationId) {
    const headers = await this.getAuthHeaders();
    const res = await api.post(
      `${CHAT_BASE}/conversations/${conversationId}/read`,
      {},
      { headers }
    );
    return res.data;
  },

  // Presence heartbeat
  async sendPresence(supportAvailable = null) {
    const headers = await this.getAuthHeaders();
    const payload = {};
    if (typeof supportAvailable === 'boolean') {
      payload.supportAvailable = supportAvailable;
    }
    const res = await api.post(`${CHAT_BASE}/presence`, payload, { headers });
    return res.data;
  },

  // Unread summary for sidebar badge
  async getUnreadSummary() {
    const res = await api.get(`${CHAT_BASE}/unread-summary`);
    return res.data;
  },

  // FAQs
  async getFaqs() {
    const res = await api.get(`${CHAT_BASE}/faqs`);
    return res.data;
  },

  async createFaq(faqData) {
    const headers = await this.getAuthHeaders();
    const res = await api.post(`${CHAT_BASE}/faqs`, faqData, { headers });
    return res.data;
  },

  async updateFaq(id, faqData) {
    const headers = await this.getAuthHeaders();
    const res = await api.put(`${CHAT_BASE}/faqs/${id}`, faqData, { headers });
    return res.data;
  },

  async deleteFaq(id) {
    const headers = await this.getAuthHeaders();
    const res = await api.delete(`${CHAT_BASE}/faqs/${id}`, { headers });
    return res.data;
  },

  // Settings
  async getSettings() {
    const res = await api.get(`${CHAT_BASE}/settings`);
    return res.data;
  },

  async updateSettings(settingsData) {
    const headers = await this.getAuthHeaders();
    const res = await api.put(`${CHAT_BASE}/settings`, settingsData, { headers });
    return res.data;
  },
};

export default adminChatService;
