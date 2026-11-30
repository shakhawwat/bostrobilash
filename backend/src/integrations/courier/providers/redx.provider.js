/**
 * Bostrobilash (বস্ত্রবিলাস) — REDX Delivery Provider Adapter
 * Merchant API integration for REDX Delivery Bangladesh.
 */

const BaseCourierProvider = require('./base.provider');
const { COURIER_PROVIDERS } = require('../courier.registry');

class RedxCourierProvider extends BaseCourierProvider {
  constructor() {
    super(COURIER_PROVIDERS.redx);
  }

  getBaseUrl(environment = 'production') {
    return this.config.apiHosts[environment] || this.config.apiHosts.production;
  }

  getHeaders(credentials) {
    this.validateCredentials(credentials);
    return {
      'Authorization': `Bearer ${credentials.accessToken}`,
      'Content-Type': 'application/json'
    };
  }

  async testConnection(credentials, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = this.getHeaders(credentials);

    // Verify token by fetching locations/divisions
    const res = await this.request(`${baseUrl}/locations/divisions`, { headers });
    const divisions = res?.divisions || [];
    return {
      success: true,
      message: `REDX connection verified. Retrieved ${divisions.length} delivery divisions.`,
      divisions
    };
  }

  async createShipment(credentials, tokens, order, options = {}, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = this.getHeaders(credentials);

    const payload = {
      customer_name: options.recipientName || order.customerName,
      customer_phone: options.recipientPhone || order.customerPhone,
      delivery_area: options.deliveryArea || order.deliveryAddress?.thana || order.deliveryAddress?.district || 'Dhaka',
      delivery_area_id: options.deliveryAreaId ? Number(options.deliveryAreaId) : undefined,
      customer_address: options.recipientAddress || order.deliveryAddress?.fullAddress || '',
      merchant_invoice_id: order.orderNumber,
      cash_collection_amount: Number(options.codAmount !== undefined ? options.codAmount : order.outstandingAmount || 0),
      parcel_weight: Number(options.weight || 0.5),
      instruction: options.note || order.customerNote || '',
      value: Number(order.totalAmount || 0)
    };

    const res = await this.request(`${baseUrl}/parcels`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    const trackingId = res?.tracking_id || res?.parcel_id;
    if (!trackingId) {
      throw new Error(res.message || 'REDX parcel creation failed: No tracking ID returned');
    }

    return {
      success: true,
      consignmentId: String(trackingId),
      trackingCode: String(trackingId),
      trackingUrl: `https://redx.com.bd/track/${trackingId}`,
      rawStatus: 'pickup_pending',
      internalStatus: this.normalizeStatus('pickup_pending'),
      rawResponse: res,
      payload
    };
  }

  async getShipmentStatus(credentials, tokens, trackingId, environment = 'production') {
    const baseUrl = this.getBaseUrl(environment);
    const headers = this.getHeaders(credentials);
    const res = await this.request(`${baseUrl}/parcels/${trackingId}`, { headers });
    const rawStatus = res?.parcel?.status || 'in_transit';

    return {
      consignmentId: String(trackingId),
      rawStatus,
      internalStatus: this.normalizeStatus(rawStatus),
      rawResponse: res
    };
  }
}

module.exports = RedxCourierProvider;
