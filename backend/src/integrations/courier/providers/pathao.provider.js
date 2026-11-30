/**
 * Bostrobilash (বস্ত্রবিলাস) — Pathao Courier Provider Adapter
 * Official Merchant API implementation for Pathao Courier Bangladesh.
 */

const BaseCourierProvider = require('./base.provider');
const { COURIER_PROVIDERS } = require('../courier.registry');

class PathaoCourierProvider extends BaseCourierProvider {
  constructor() {
    super(COURIER_PROVIDERS.pathao);
  }

  getBaseUrl(environment = 'production') {
    return this.config.apiHosts[environment] || this.config.apiHosts.production;
  }

  /**
   * Generates or refreshes OAuth2 token.
   */
  async authenticate(credentials, environment = 'production') {
    this.validateCredentials(credentials);
    const baseUrl = this.getBaseUrl(environment);

    const payload = {
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      username: credentials.username,
      password: credentials.password,
      grant_type: 'password'
    };

    const res = await this.request(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.access_token) {
      throw new Error(res.message || 'Pathao authentication failed: No access token returned');
    }

    return {
      accessToken: res.access_token,
      refreshToken: res.refresh_token,
      expiresIn: res.expires_in,
      tokenType: res.token_type || 'Bearer',
      issuedAt: new Date().toISOString()
    };
  }

  /**
   * Refreshes OAuth2 token using refresh_token.
   */
  async refreshToken(credentials, tokens, environment = 'production') {
    if (!tokens || !tokens.refreshToken) {
      return await this.authenticate(credentials, environment);
    }
    const baseUrl = this.getBaseUrl(environment);

    const payload = {
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      refresh_token: tokens.refreshToken,
      grant_type: 'refresh_token'
    };

    try {
      const res = await this.request(`${baseUrl}/aladdin/api/v1/issue-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      return {
        accessToken: res.access_token,
        refreshToken: res.refresh_token || tokens.refreshToken,
        expiresIn: res.expires_in,
        tokenType: res.token_type || 'Bearer',
        issuedAt: new Date().toISOString()
      };
    } catch {
      // Fallback to full re-authentication
      return await this.authenticate(credentials, environment);
    }
  }

  async getAuthHeaders(credentials, tokens, environment = 'production') {
    let token = tokens?.accessToken;
    if (!token) {
      const authResult = await this.authenticate(credentials, environment);
      token = authResult.accessToken;
    }
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Tests connection by authenticating and fetching merchant stores.
   */
  async testConnection(credentials, environment = 'production') {
    const tokenInfo = await this.authenticate(credentials, environment);
    const baseUrl = this.getBaseUrl(environment);

    const storeRes = await this.request(`${baseUrl}/aladdin/api/v1/merchant/stores`, {
      headers: {
        'Authorization': `Bearer ${tokenInfo.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const stores = storeRes?.data?.data || storeRes?.data || [];
    return {
      success: true,
      message: `Connection successful. Retrieved ${stores.length} merchant store(s).`,
      tokenInfo,
      stores
    };
  }

  /**
   * Retrieves merchant stores list.
   */
  async getStores(credentials, tokens, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/merchant/stores`, { headers });
    return res?.data?.data || res?.data || [];
  }

  /**
   * Creates a new store.
   */
  async createStore(credentials, tokens, storeData, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/merchant/stores`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: storeData.name,
        contact_name: storeData.contactName,
        contact_number: storeData.contactNumber,
        secondary_contact: storeData.secondaryContact || '',
        address: storeData.address,
        city_id: Number(storeData.cityId),
        zone_id: Number(storeData.zoneId),
        area_id: Number(storeData.areaId)
      })
    });
    return res?.data || res;
  }

  /**
   * Fetches cities in Bangladesh (country ID = 1).
   */
  async getCities(credentials, tokens, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/countries/1/city-list`, { headers });
    return res?.data?.data || res?.data || [];
  }

  /**
   * Fetches zones within a city.
   */
  async getZones(credentials, tokens, cityId, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/cities/${cityId}/zone-list`, { headers });
    return res?.data?.data || res?.data || [];
  }

  /**
   * Fetches areas within a zone.
   */
  async getAreas(credentials, tokens, zoneId, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/zones/${zoneId}/area-list`, { headers });
    return res?.data?.data || res?.data || [];
  }

  /**
   * Calculates delivery charge.
   */
  async calculatePrice(credentials, tokens, params, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/merchant/price-plan`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        store_id: Number(params.storeId),
        item_type: Number(params.itemType || 2), // 2 = Parcel
        delivery_type: Number(params.deliveryType || 48), // 48 = Normal
        item_weight: Number(params.weight || 0.5),
        recipient_city: Number(params.cityId),
        recipient_zone: Number(params.zoneId)
      })
    });
    return res?.data || res;
  }

  /**
   * Creates a single shipment parcel order.
   */
  async createShipment(credentials, tokens, order, options = {}, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);

    const storeId = options.storeId || options.defaultStoreId;
    if (!storeId) {
      throw new Error('Pathao dispatch requires a Pickup Store ID.');
    }

    const payload = {
      store_id: Number(storeId),
      merchant_order_id: order.orderNumber,
      recipient_name: options.recipientName || order.customerName,
      recipient_phone: options.recipientPhone || order.customerPhone,
      recipient_address: options.recipientAddress || order.deliveryAddress?.fullAddress || '',
      recipient_city: Number(options.cityId || 1), // Default 1 (Dhaka) if unspecified
      recipient_zone: Number(options.zoneId || 1),
      recipient_area: options.areaId ? Number(options.areaId) : undefined,
      delivery_type: Number(options.deliveryType || 48),
      item_type: Number(options.itemType || 2),
      special_instruction: options.specialInstruction || order.customerNote || '',
      item_quantity: options.itemQuantity || (order.items?.reduce((acc, it) => acc + (it.quantity || 1), 0)) || 1,
      item_weight: Number(options.weight || 0.5),
      amount_to_collect: Number(options.codAmount !== undefined ? options.codAmount : order.outstandingAmount || order.totalAmount || 0),
      item_description: options.itemDescription || (order.items?.map(it => it.title).join(', ')) || 'Apparel & Clothing'
    };

    const res = await this.request(`${baseUrl}/aladdin/api/v1/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    const data = res?.data || res;
    const consignmentId = data.consignment_id;
    return {
      success: true,
      consignmentId,
      trackingCode: consignmentId,
      trackingUrl: `https://pathao.com/track/?consignment_id=${consignmentId}`,
      deliveryFee: data.delivery_fee || 0,
      rawResponse: res,
      payload
    };
  }

  /**
   * Bulk order booking.
   */
  async createBulkShipments(credentials, tokens, orders, options = {}, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);

    const preparedOrders = orders.map(({ order, specificOptions }) => {
      const opt = { ...options, ...(specificOptions || {}) };
      return {
        store_id: Number(opt.storeId || opt.defaultStoreId),
        merchant_order_id: order.orderNumber,
        recipient_name: opt.recipientName || order.customerName,
        recipient_phone: opt.recipientPhone || order.customerPhone,
        recipient_address: opt.recipientAddress || order.deliveryAddress?.fullAddress || '',
        recipient_city: Number(opt.cityId || 1),
        recipient_zone: Number(opt.zoneId || 1),
        recipient_area: opt.areaId ? Number(opt.areaId) : undefined,
        delivery_type: Number(opt.deliveryType || 48),
        item_type: Number(opt.itemType || 2),
        special_instruction: opt.specialInstruction || order.customerNote || '',
        item_quantity: opt.itemQuantity || 1,
        item_weight: Number(opt.weight || 0.5),
        amount_to_collect: Number(opt.codAmount !== undefined ? opt.codAmount : order.outstandingAmount || 0),
        item_description: opt.itemDescription || 'Clothing'
      };
    });

    const res = await this.request(`${baseUrl}/aladdin/api/v1/orders/bulk`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ orders: preparedOrders })
    });

    return res?.data || res;
  }

  /**
   * Retrieves shipment status and short info.
   */
  async getShipmentStatus(credentials, tokens, consignmentId, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = await this.getAuthHeaders(credentials, tokens, environment);
    const res = await this.request(`${baseUrl}/aladdin/api/v1/orders/${consignmentId}/info`, { headers });
    const data = res?.data || res;
    const rawStatus = data.order_status || data.delivery_status || 'dispatched';

    return {
      consignmentId,
      rawStatus,
      internalStatus: this.normalizeStatus(rawStatus),
      rawResponse: res
    };
  }
}

module.exports = PathaoCourierProvider;
