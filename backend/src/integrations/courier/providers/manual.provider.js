/**
 * Bostrobilash (বস্ত্রবিলাস) — Manual Courier Provider Adapter
 * For branch-based couriers (Sundarban, SA Paribahan, Delivery Tiger) and Custom/Private couriers.
 */

const BaseCourierProvider = require('./base.provider');
const { getProviderById } = require('../courier.registry');

class ManualCourierProvider extends BaseCourierProvider {
  constructor(providerId = 'custom') {
    const config = getProviderById(providerId) || getProviderById('custom');
    super(config);
  }

  async testConnection() {
    return {
      success: true,
      message: `${this.name} manual configuration saved. Direct API is pending/manual. Consignments can be entered manually.`
    };
  }

  async createShipment(credentials, tokens, order, options = {}) {
    // Generate internal tracking or use administrator-provided consignment number
    const customTracking = options.consignmentId || options.trackingCode || `${this.id.toUpperCase()}-${order.orderNumber}`;
    let trackingUrl = '';

    if (this.id === 'sundarban') {
      trackingUrl = `https://sundarbancourierltd.com`;
    } else if (this.id === 'sa_paribahan') {
      trackingUrl = `https://saparibahan.com`;
    } else if (credentials?.websiteUrl) {
      trackingUrl = credentials.websiteUrl.replace('{{tracking_number}}', customTracking);
    }

    return {
      success: true,
      consignmentId: customTracking,
      trackingCode: customTracking,
      trackingUrl,
      rawStatus: 'dispatched_manual',
      internalStatus: 'dispatched',
      payload: options
    };
  }

  async getShipmentStatus(credentials, tokens, identifier) {
    return {
      consignmentId: identifier,
      rawStatus: 'manual_tracking',
      internalStatus: 'in_transit'
    };
  }
}

module.exports = ManualCourierProvider;
