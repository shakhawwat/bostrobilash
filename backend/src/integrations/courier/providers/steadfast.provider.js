/**
 * Bostrobilash (বস্ত্রবিলাস) — Steadfast Courier Provider Adapter
 * Official Merchant API implementation for Steadfast Courier Bangladesh.
 */

const BaseCourierProvider = require('./base.provider');
const { COURIER_PROVIDERS } = require('../courier.registry');

class SteadfastCourierProvider extends BaseCourierProvider {
  constructor() {
    super(COURIER_PROVIDERS.steadfast);
  }

  getBaseUrl() {
    return this.config.apiHosts.production;
  }

  getHeaders(credentials) {
    this.validateCredentials(credentials);
    return {
      'Api-Key': credentials.apiKey,
      'Secret-Key': credentials.secretKey,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Tests connection by checking merchant balance.
   */
  async testConnection(credentials) {
    const balanceInfo = await this.getBalance(credentials);
    return {
      success: true,
      message: `Steadfast connection verified. Current account balance: ৳${balanceInfo.balance || 0}`,
      balance: balanceInfo.balance,
      raw: balanceInfo.raw
    };
  }

  /**
   * Retrieves current merchant balance.
   */
  async getBalance(credentials) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);
    const res = await this.request(`${baseUrl}/get_balance`, { headers });

    if (res.status !== 200 && res.current_balance === undefined) {
      throw new Error(res.message || 'Failed to retrieve balance from Steadfast');
    }

    return {
      balance: Number(res.current_balance || 0),
      raw: res
    };
  }

  /**
   * Single parcel booking.
   */
  async createShipment(credentials, tokens, order, options = {}) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);

    const codAmount = Number(
      options.codAmount !== undefined ? options.codAmount : order.outstandingAmount || order.totalAmount || 0
    );

    const payload = {
      invoice: String(order.orderNumber).trim(),
      recipient_name: String(options.recipientName || order.customerName).trim(),
      recipient_phone: String(options.recipientPhone || order.customerPhone).trim(),
      recipient_address: String(options.recipientAddress || order.deliveryAddress?.fullAddress || '').trim(),
      cod_amount: codAmount,
      note: String(options.note || order.customerNote || 'Handle with care - Bostrobilash').trim()
    };

    const res = await this.request(`${baseUrl}/create_order`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (res.status !== 200 || !res.consignment) {
      throw new Error(res.message || res.errors || 'Steadfast booking failed.');
    }

    const consignment = res.consignment;
    const consignmentId = String(consignment.consignment_id);
    const trackingCode = String(consignment.tracking_code || consignmentId);

    return {
      success: true,
      consignmentId,
      trackingCode,
      trackingUrl: `https://steadfast.com.bd/t/${trackingCode}`,
      rawStatus: consignment.status || 'in_review',
      internalStatus: this.normalizeStatus(consignment.status || 'in_review'),
      rawResponse: res,
      payload
    };
  }

  /**
   * Bulk parcel booking.
   */
  async createBulkShipments(credentials, tokens, orders, options = {}) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);

    const bulkData = orders.map(({ order, specificOptions }) => {
      const opt = { ...options, ...(specificOptions || {}) };
      const cod = Number(
        opt.codAmount !== undefined ? opt.codAmount : order.outstandingAmount || order.totalAmount || 0
      );
      return {
        invoice: String(order.orderNumber).trim(),
        recipient_name: String(opt.recipientName || order.customerName).trim(),
        recipient_phone: String(opt.recipientPhone || order.customerPhone).trim(),
        recipient_address: String(opt.recipientAddress || order.deliveryAddress?.fullAddress || '').trim(),
        cod_amount: cod,
        note: String(opt.note || order.customerNote || '').trim()
      };
    });

    const res = await this.request(`${baseUrl}/create_order/bulk-order`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ data: bulkData })
    });

    return res;
  }

  /**
   * Retrieves shipment status.
   */
  async getShipmentStatus(credentials, tokens, identifier) {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders(credentials);

    let res = null;
    // Check by consignment ID first
    if (/^\d+$/.test(identifier)) {
      res = await this.request(`${baseUrl}/status_by_cid/${identifier}`, { headers });
    } else {
      res = await this.request(`${baseUrl}/status_by_invoice/${identifier}`, { headers });
    }

    const rawStatus = res?.delivery_status || res?.status || 'in_review';
    return {
      consignmentId: String(identifier),
      rawStatus,
      internalStatus: this.normalizeStatus(rawStatus),
      rawResponse: res
    };
  }
}

module.exports = SteadfastCourierProvider;
