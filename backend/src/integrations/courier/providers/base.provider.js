/**
 * Bostrobilash (বস্ত্রবিলাস) — Base Courier Provider Adapter
 * Shared interface and secure HTTP helper with bounded timeouts and error sanitization.
 */

const { normalizeCourierStatus, INTERNAL_STATUSES } = require('../courier.status');

// Strict HTTPS Host Allowlist for courier providers
const ALLOWED_COURIER_HOSTS = new Set([
  'api.pathao.com',
  'api-hermes.pathao.com',
  'portal.steadfast.com.bd',
  'openapi.redx.com.bd',
  'sandbox.redx.com.bd',
  'backoffice.ecourier.com.bd',
  'api.paperfly.com.bd',
  'api.carrybee.com'
]);

class BaseCourierProvider {
  constructor(providerConfig) {
    this.id = providerConfig.id;
    this.name = providerConfig.name;
    this.config = providerConfig;
  }

  /**
   * Safe fetch with strict timeout and sanitized error handling.
   * @param {string} url - Target URL
   * @param {object} options - Fetch options
   * @param {number} timeoutMs - Timeout in milliseconds (default 8000ms)
   * @returns {Promise<any>}
   */
  async request(url, options = {}, timeoutMs = 8000) {
    let parsedUrl = null;
    try {
      parsedUrl = new URL(url);
    } catch {
      throw new Error(`Invalid URL format: ${url}`);
    }

    if (parsedUrl.protocol !== 'https:') {
      throw new Error(`Insecure protocol "${parsedUrl.protocol}" rejected. Only HTTPS requests are allowed.`);
    }

    if (!ALLOWED_COURIER_HOSTS.has(parsedUrl.hostname)) {
      throw new Error(`Blocked outbound request to "${parsedUrl.hostname}". Host is not in the approved courier allowlist.`);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const headers = {
      'Accept': 'application/json',
      'User-Agent': 'Bostrobilash-Courier-Gateway/1.0',
      ...(options.headers || {})
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      let data = null;
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        try {
          data = JSON.parse(text);
        } catch {
          data = { rawText: text };
        }
      }

      if (!response.ok) {
        const errorMessage = data?.message || data?.error || data?.errors || `HTTP Error ${response.status}`;
        const err = new Error(typeof errorMessage === 'object' ? JSON.stringify(errorMessage) : errorMessage);
        err.status = response.status;
        err.data = data;
        throw err;
      }

      return data;
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        const timeoutErr = new Error(`Connection to ${this.name} timed out after ${timeoutMs}ms`);
        timeoutErr.code = 'ETIMEDOUT';
        throw timeoutErr;
      }
      throw err;
    }
  }

  /**
   * Validates credential fields against provider requirements.
   * @param {object} credentials
   */
  validateCredentials(credentials) {
    if (!credentials || typeof credentials !== 'object') {
      throw new Error('Credentials object is required.');
    }
    const required = this.config.requiredFields || [];
    for (const field of required) {
      if (field.required && (!credentials[field.key] || String(credentials[field.key]).trim() === '')) {
        throw new Error(`Missing required field: ${field.label || field.key}`);
      }
    }
    return true;
  }

  /**
   * Tests the connection with provider.
   */
  async testConnection(credentials, environment = 'production') {
    throw new Error(`testConnection is not implemented for ${this.name}`);
  }

  /**
   * Authenticate / Issue token.
   */
  async authenticate(credentials, environment = 'production') {
    return null;
  }

  /**
   * Refresh token.
   */
  async refreshToken(credentials, tokens, environment = 'production') {
    return null;
  }

  /**
   * Get list of merchant pickup stores / warehouses.
   */
  async getStores(credentials, tokens, environment = 'production') {
    return [];
  }

  /**
   * Create a new store / warehouse.
   */
  async createStore(credentials, tokens, storeData, environment = 'production') {
    throw new Error(`createStore is not supported by ${this.name}`);
  }

  /**
   * Fetch cities / districts.
   */
  async getCities(credentials, tokens, environment = 'production') {
    return [];
  }

  /**
   * Fetch zones within city.
   */
  async getZones(credentials, tokens, cityId, environment = 'production') {
    return [];
  }

  /**
   * Fetch areas within zone.
   */
  async getAreas(credentials, tokens, zoneId, environment = 'production') {
    return [];
  }

  /**
   * Calculate shipping rate.
   */
  async calculatePrice(credentials, tokens, params, environment = 'production') {
    throw new Error(`calculatePrice is not supported by ${this.name}`);
  }

  /**
   * Create single parcel shipment.
   */
  async createShipment(credentials, tokens, order, options = {}, environment = 'production') {
    throw new Error(`createShipment is not implemented for ${this.name}`);
  }

  /**
   * Create bulk parcel shipments.
   */
  async createBulkShipments(credentials, tokens, orders, options = {}, environment = 'production') {
    throw new Error(`createBulkShipments is not implemented for ${this.name}`);
  }

  /**
   * Retrieve shipment status and tracking details.
   */
  async getShipmentStatus(credentials, tokens, identifier, environment = 'production') {
    throw new Error(`getShipmentStatus is not implemented for ${this.name}`);
  }

  /**
   * Retrieve merchant balance.
   */
  async getBalance(credentials, tokens, environment = 'production') {
    throw new Error(`getBalance is not supported by ${this.name}`);
  }

  /**
   * Normalize raw status to internal status.
   */
  normalizeStatus(rawStatus) {
    return normalizeCourierStatus(this.id, rawStatus);
  }
}

module.exports = BaseCourierProvider;
