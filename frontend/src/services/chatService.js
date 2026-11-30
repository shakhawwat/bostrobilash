import axios from 'axios';

const API_BASE = '/api/v1/chat';

// Manage local guest token in localStorage as fallback to cookie
const GUEST_TOKEN_KEY = 'bb_chat_guest_token';

export const getStoredGuestToken = () => {
  return localStorage.getItem(GUEST_TOKEN_KEY) || '';
};

export const setStoredGuestToken = (token) => {
  if (token) {
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
};

const getHeaders = () => {
  const token = getStoredGuestToken();
  const headers = {};
  if (token) {
    headers['x-chat-guest-token'] = token;
  }
  return headers;
};

export const chatService = {
  // Public config and FAQ items
  getConfig: async () => {
    const res = await axios.get(`${API_BASE}/config`);
    return res.data;
  },

  // Initialize or restore session
  initSession: async (language = 'bn') => {
    const res = await axios.post(
      `${API_BASE}/session`,
      { language },
      { headers: getHeaders(), withCredentials: true }
    );
    if (res.data?.data?.guestToken) {
      setStoredGuestToken(res.data.data.guestToken);
    }
    return res.data;
  },

  // Fetch messages with optional timestamp cursor
  getMessages: async (since = null, signal = null) => {
    const params = { _t: Date.now() };
    if (since) params.since = since;
    const res = await axios.get(`${API_BASE}/messages`, {
      params,
      headers: {
        ...getHeaders(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
      },
      signal,
      withCredentials: true,
    });
    return res.data;
  },

  // Post new customer message
  sendMessage: async ({ text, clientMessageId, language = 'bn', customerInfo = null }) => {
    const res = await axios.post(
      `${API_BASE}/messages`,
      { text, clientMessageId, language, customerInfo },
      { headers: getHeaders(), withCredentials: true }
    );
    return res.data;
  },

  // Explicit handover to human agent
  requestHandover: async (language = 'bn') => {
    const res = await axios.post(
      `${API_BASE}/handover`,
      { language },
      { headers: getHeaders(), withCredentials: true }
    );
    return res.data;
  },

  // Mark customer unread as 0
  markRead: async () => {
    const res = await axios.post(
      `${API_BASE}/read`,
      {},
      { headers: getHeaders(), withCredentials: true }
    );
    return res.data;
  },
};

export default chatService;
