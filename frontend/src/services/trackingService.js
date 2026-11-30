/**
 * Bostrobilash Centralized Meta Pixel & Tracking Service
 * Adapts the Official Meta Pixel base code with dynamic configuration from MongoDB Atlas,
 * single script injection, React Router page view tracking, advertising consent controls,
 * localhost exclusion by default, and robust deduplication.
 */
import api from './api';

let pixelInitialized = false;
let currentPixelId = null;
let trackingConfig = null;
const firedEvents = new Set();

/**
 * Sanitizes the current page URL for tracking logs (stripping sensitive queries)
 */
function getSanitizedUrl() {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('token');
    url.searchParams.delete('accessToken');
    url.searchParams.delete('password');
    return url.toString();
  } catch {
    return window.location.pathname;
  }
}

/**
 * Initializes the official Meta Pixel base script dynamically based on MongoDB settings
 */
export async function initMetaTracking() {
  if (typeof window === 'undefined') return;

  const pathname = window.location.pathname;
  // Exclude all admin routes and private order memo routes
  if (pathname.startsWith('/admin') || pathname.includes('/memo') || pathname.includes('/invoice')) {
    return;
  }

  try {
    const res = await api.get('/tracking/public');
    if (!res.data || !res.data.success || !res.data.data) return;

    trackingConfig = res.data.data;
    if (!trackingConfig.enabled || !trackingConfig.pixelId) {
      return;
    }

    // Disable on localhost by default if configured
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocalhost && trackingConfig.disableDevTraffic !== false) {
      // In development mode, allow simulated logging without polluting Meta Analytics
      return;
    }

    // Advertising consent verification
    if (trackingConfig.requireConsent) {
      const consentGiven = localStorage.getItem('bb_tracking_consent');
      if (consentGiven !== 'accepted') {
        return;
      }
    }

    // Official Meta Pixel Base Code Injection (Adapted for Dynamic React Context)
    if (!pixelInitialized || currentPixelId !== trackingConfig.pixelId) {
      /* eslint-disable */
      if (!window.fbq) {
        !(function (f, b, e, v, n, t, s) {
          if (f.fbq) return;
          n = f.fbq = function () {
            n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
          };
          if (!f._fbq) f._fbq = n;
          n.push = n;
          n.loaded = !0;
          n.version = '2.0';
          n.queue = [];
          t = b.createElement(e);
          t.async = !0;
          t.src = v;
          s = b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t, s);
        })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      }
      /* eslint-enable */

      window.fbq('init', String(trackingConfig.pixelId).trim());
      pixelInitialized = true;
      currentPixelId = String(trackingConfig.pixelId).trim();

      // Track initial PageView once after initialization
      trackPageView(window.location.pathname);
    }
  } catch (err) {
    console.debug('Tracking initialization skipped:', err.message);
  }
}

/**
 * Tracks a standard or custom Meta Pixel event with stable eventId deduplication
 */
export function trackMetaEvent(eventName, params = {}, customEventId = null) {
  try {
    if (typeof window === 'undefined') return null;

    const pathname = window.location.pathname || '';
    if (pathname.startsWith('/admin') || pathname.includes('/memo') || pathname.includes('/invoice')) {
      return null;
    }

    // Check consent if required
    if (trackingConfig && trackingConfig.requireConsent) {
      try {
        const consentGiven = localStorage.getItem('bb_tracking_consent');
        if (consentGiven !== 'accepted') {
          return null;
        }
      } catch {}
    }

    // Generate or use stable eventId
    const eventId = customEventId || `ev_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Deduplication key prevents duplicate fires from React Strict Mode / remounts
    const dedupeKey = `${eventName}_${customEventId || params.orderId || params.content_ids || pathname}`;
    if (firedEvents.has(dedupeKey)) {
      return eventId;
    }
    firedEvents.add(dedupeKey);

    // If pixel initialized, push to fbq safely
    if (typeof window.fbq === 'function') {
      try {
        window.fbq('track', eventName, params, { eventID: eventId });
      } catch (fbqErr) {
        console.debug('fbq dispatch error:', fbqErr);
      }
    }

    // Log to backend for transmission overview & auditing
    api.post('/tracking/log-event', {
      eventName,
      eventId,
      orderNumber: params.orderId || null,
      value: params.value || 0,
      currency: params.currency || 'BDT',
      eventSourceUrl: getSanitizedUrl()
    }).catch(() => {});

    return eventId;
  } catch (err) {
    console.debug('trackMetaEvent suppressed error:', err);
    return null;
  }
}

/**
 * Standard Events Implementation
 */
export const trackPageView = (url) => {
  try {
    const pageKey = `pageview_${url || (typeof window !== 'undefined' ? window.location.pathname : '')}`;
    if (firedEvents.has(pageKey)) return;
    firedEvents.add(pageKey);

    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      try {
        window.fbq('track', 'PageView');
      } catch {}
    }

    api.post('/tracking/log-event', {
      eventName: 'PageView',
      eventId: `pv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      orderNumber: null,
      value: 0,
      currency: 'BDT',
      eventSourceUrl: getSanitizedUrl()
    }).catch(() => {});
  } catch (err) {
    console.debug('trackPageView suppressed error:', err);
  }
};

export const trackViewContent = (product) => {
  if (!product) return;
  const price = (product.salePrice || product.regularPrice || 0) / 100;
  trackMetaEvent('ViewContent', {
    content_name: product.name,
    content_ids: [String(product.sku || product._id)],
    content_type: 'product',
    value: price,
    currency: 'BDT'
  }, `vc_${product._id}`);
};

export const trackSearch = (searchQuery) => {
  if (!searchQuery) return;
  trackMetaEvent('Search', {
    search_string: searchQuery,
    currency: 'BDT'
  });
};

export const trackAddToCart = (product, variant, quantity = 1) => {
  if (!product) return;
  const unitPrice = (variant?.salePrice || variant?.regularPrice || product.salePrice || product.regularPrice || 0) / 100;
  trackMetaEvent('AddToCart', {
    content_name: product.name,
    content_ids: [String(variant?.sku || product.sku || product._id)],
    content_type: 'product',
    value: unitPrice * quantity,
    currency: 'BDT',
    contents: [{
      id: String(variant?.sku || product.sku || product._id),
      quantity: quantity,
      item_price: unitPrice
    }]
  });
};

export const trackAddToWishlist = (product) => {
  if (!product) return;
  const price = (product.salePrice || product.regularPrice || 0) / 100;
  trackMetaEvent('AddToWishlist', {
    content_name: product.name,
    content_ids: [String(product.sku || product._id)],
    content_type: 'product',
    value: price,
    currency: 'BDT'
  });
};

export const trackInitiateCheckout = (cartItems = [], totalAmount = 0) => {
  if (!cartItems || !cartItems.length) return;
  trackMetaEvent('InitiateCheckout', {
    content_ids: cartItems.map(item => String(item.sku || item.productId || item._id)),
    content_type: 'product',
    num_items: cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0),
    value: totalAmount / 100,
    currency: 'BDT'
  });
};

export const trackPurchase = (order) => {
  if (!order || !order.orderNumber) return;
  const strategy = trackingConfig?.purchaseStrategy || 'order_created';
  const isPurchase = strategy === 'order_created';
  const eventName = isPurchase ? 'Purchase' : 'OrderPlaced';
  const eventId = `order_${order.orderNumber}_${eventName.toLowerCase()}`;
  const amountBdt = (order.totalAmount || 0) / 100;

  trackMetaEvent(eventName, {
    content_ids: (order.items || []).map(i => String(i.sku || i.productId)),
    content_type: 'product',
    num_items: (order.items || []).reduce((acc, i) => acc + (i.quantity || 1), 0),
    value: amountBdt,
    currency: 'BDT',
    orderId: order.orderNumber
  }, eventId);
};

export const trackContact = () => {
  trackMetaEvent('Contact');
};

export default {
  initMetaTracking,
  trackMetaEvent,
  trackPageView,
  trackViewContent,
  trackSearch,
  trackAddToCart,
  trackAddToWishlist,
  trackInitiateCheckout,
  trackPurchase,
  trackContact
};
