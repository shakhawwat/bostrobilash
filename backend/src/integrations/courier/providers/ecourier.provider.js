/**
 * Bostrobilash (বস্ত্রবিলাস) — eCourier Provider Adapter
 * Merchant API integration for eCourier Bangladesh.
 */

const BaseCourierProvider = require('./base.provider');
const { COURIER_PROVIDERS } = require('../courier.registry');

class ECourierProvider extends BaseCourierProvider {
  constructor() {
    super(COURIER_PROVIDERS.ecourier);
  }

  getBaseUrl() {
    return this.config.apiHosts.production;
  }

  getHeaders(credentials) {
    this.validateCredentials(credentials);
    return {
      'API-KEY': credentials.apiKey,
      'API-SECRET': credentials.apiSecret,
      'USER-ID': credentials.userId,
      'Content-Type': 'application/json'
    };
  }

  async testConnection(credentials) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);

    // Call packages or city-list to verify API credentials
    const res = await this.request(`${baseUrl}/city-list`, {
      method: 'POST',
      headers,
      body: JSON.stringify({})
    });

    if (res.response_code !== 200 && !res.city) {
      throw new Error(res.message || 'eCourier credentials check failed');
    }

    return {
      success: true,
      message: 'eCourier connection verified successfully.',
      raw: res
    };
  }

  async createShipment(credentials, tokens, order, options = {}) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);

    const payload = {
      recipient_name: options.recipientName || order.customerName,
      recipient_mobile: options.recipientPhone || order.customerPhone,
      recipient_city: options.city || order.deliveryAddress?.district || 'Dhaka',
      recipient_area: options.area || order.deliveryAddress?.thana || 'Dhaka',
      recipient_address: options.recipientAddress || order.deliveryAddress?.fullAddress || '',
      package_code: options.packageCode || '#100',
      product_price: Number(options.codAmount !== undefined ? options.codAmount : order.outstandingAmount || 0),
      payment_method: 'COD',
      parcel_detail: order.items?.map(i => i.title).join(', ') || 'Apparel',
      parcel_type: 'BOX',
      number_of_item: order.items?.reduce((a, b) => a + (b.quantity || 1), 0) || 1,
      actual_product_price: Number(order.totalAmount || 0)
    };

    const res = await this.request(`${baseUrl}/order-place`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    const trackingNumber = res?.ID || res?.ecr;
    if (!trackingNumber) {
      throw new Error(res.message || 'eCourier booking failed: No tracking number returned');
    }

    return {
      success: true,
      consignmentId: String(trackingNumber),
      trackingCode: String(trackingNumber),
      trackingUrl: `https://ecourier.com.bd/track/?ecr=${trackingNumber}`,
      rawStatus: 'order_placed',
      internalStatus: this.normalizeStatus('order_placed'),
      rawResponse: res,
      payload
    };
  }

  async getShipmentStatus(credentials, tokens, trackingNumber) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);
    const res = await this.request(`${baseUrl}/track`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ecr: trackingNumber })
    });

    const rawStatus = res?.status || 'in_transit';
    return {
      consignmentId: String(trackingNumber),
      rawStatus,
      internalStatus: this.normalizeStatus(rawStatus),
      rawResponse: res
    };
  }
}

module.exports = ECourierProvider;
