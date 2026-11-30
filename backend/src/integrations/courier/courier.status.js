/**
 * Bostrobilash (বস্ত্রবিলাস) — Courier Shipment Status Normalization
 * Standardizes raw statuses across all courier providers into consistent internal statuses.
 */

const INTERNAL_STATUSES = {
  DRAFT: 'draft',
  PENDING_DISPATCH: 'pending_dispatch',
  DISPATCHED: 'dispatched',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  PARTIALLY_DELIVERED: 'partially_delivered',
  RETURNED: 'returned',
  CANCELLED: 'cancelled',
  FAILED: 'failed'
};

const STATUS_LABELS = {
  [INTERNAL_STATUSES.DRAFT]: 'Draft',
  [INTERNAL_STATUSES.PENDING_DISPATCH]: 'Pending Dispatch',
  [INTERNAL_STATUSES.DISPATCHED]: 'Dispatched to Courier',
  [INTERNAL_STATUSES.IN_TRANSIT]: 'In Transit',
  [INTERNAL_STATUSES.DELIVERED]: 'Delivered',
  [INTERNAL_STATUSES.PARTIALLY_DELIVERED]: 'Partially Delivered',
  [INTERNAL_STATUSES.RETURNED]: 'Returned',
  [INTERNAL_STATUSES.CANCELLED]: 'Cancelled',
  [INTERNAL_STATUSES.FAILED]: 'Failed Delivery'
};

/**
 * Normalizes provider-specific raw status to internal status.
 * @param {string} provider - Provider key (pathao, steadfast, redx, etc.)
 * @param {string} rawStatus - Raw status string from courier
 * @returns {string}
 */
function normalizeCourierStatus(provider, rawStatus) {
  if (!rawStatus) return INTERNAL_STATUSES.PENDING_DISPATCH;
  const status = String(rawStatus).toLowerCase().trim().replace(/[-_\s]+/g, '_');

  switch (provider) {
    case 'pathao':
      if (['order_created', 'order_placed', 'pickup_requested'].includes(status)) {
        return INTERNAL_STATUSES.DISPATCHED;
      }
      if (['picked', 'in_transit', 'assigned_for_delivery', 'on_hold'].includes(status)) {
        return INTERNAL_STATUSES.IN_TRANSIT;
      }
      if (['delivered', 'payment_invoice'].includes(status)) {
        return INTERNAL_STATUSES.DELIVERED;
      }
      if (['partial_delivered'].includes(status)) {
        return INTERNAL_STATUSES.PARTIALLY_DELIVERED;
      }
      if (['returned', 'return_received_by_merchant', 'return_in_transit'].includes(status)) {
        return INTERNAL_STATUSES.RETURNED;
      }
      if (['cancelled'].includes(status)) {
        return INTERNAL_STATUSES.CANCELLED;
      }
      if (['failed_delivery'].includes(status)) {
        return INTERNAL_STATUSES.FAILED;
      }
      break;

    case 'steadfast':
      if (['in_review', 'pending', 'pending_pickup'].includes(status)) {
        return INTERNAL_STATUSES.DISPATCHED;
      }
      if (['in_transit', 'picked', 'processing'].includes(status)) {
        return INTERNAL_STATUSES.IN_TRANSIT;
      }
      if (['delivered', 'delivered_approval_pending'].includes(status)) {
        return INTERNAL_STATUSES.DELIVERED;
      }
      if (['partial_delivered'].includes(status)) {
        return INTERNAL_STATUSES.PARTIALLY_DELIVERED;
      }
      if (['cancelled'].includes(status)) {
        return INTERNAL_STATUSES.CANCELLED;
      }
      if (['cancelled_in_transit', 'return', 'returned'].includes(status)) {
        return INTERNAL_STATUSES.RETURNED;
      }
      if (['hold', 'unknown'].includes(status)) {
        return INTERNAL_STATUSES.IN_TRANSIT;
      }
      break;

    case 'redx':
      if (['pickup_pending', 'ready_for_pickup'].includes(status)) {
        return INTERNAL_STATUSES.DISPATCHED;
      }
      if (['picked_up', 'in_transit', 'out_for_delivery'].includes(status)) {
        return INTERNAL_STATUSES.IN_TRANSIT;
      }
      if (['delivered'].includes(status)) {
        return INTERNAL_STATUSES.DELIVERED;
      }
      if (['partially_delivered'].includes(status)) {
        return INTERNAL_STATUSES.PARTIALLY_DELIVERED;
      }
      if (['returned', 'return_completed'].includes(status)) {
        return INTERNAL_STATUSES.RETURNED;
      }
      if (['cancelled'].includes(status)) {
        return INTERNAL_STATUSES.CANCELLED;
      }
      break;

    case 'ecourier':
      if (['order_placed', 'pickup_requested'].includes(status)) {
        return INTERNAL_STATUSES.DISPATCHED;
      }
      if (['in_transit', 'reached_hub', 'out_for_delivery'].includes(status)) {
        return INTERNAL_STATUSES.IN_TRANSIT;
      }
      if (['delivered'].includes(status)) {
        return INTERNAL_STATUSES.DELIVERED;
      }
      if (['returned', 'return_pending'].includes(status)) {
        return INTERNAL_STATUSES.RETURNED;
      }
      if (['cancelled'].includes(status)) {
        return INTERNAL_STATUSES.CANCELLED;
      }
      break;

    default:
      if (status.includes('deliver') && !status.includes('fail') && !status.includes('cancel')) {
        return INTERNAL_STATUSES.DELIVERED;
      }
      if (status.includes('return')) {
        return INTERNAL_STATUSES.RETURNED;
      }
      if (status.includes('transit') || status.includes('shipped') || status.includes('picked')) {
        return INTERNAL_STATUSES.IN_TRANSIT;
      }
      if (status.includes('cancel')) {
        return INTERNAL_STATUSES.CANCELLED;
      }
      if (status.includes('dispatch') || status.includes('book') || status.includes('created')) {
        return INTERNAL_STATUSES.DISPATCHED;
      }
      break;
  }

  return INTERNAL_STATUSES.IN_TRANSIT;
}

module.exports = {
  INTERNAL_STATUSES,
  STATUS_LABELS,
  normalizeCourierStatus
};
