const { MetaTrackingSettings, TrackingEventLog, ActivityLog } = require('../models');
const { encryptSecret, decryptSecret } = require('../utils/cryptoUtil');
const { testCapiConnection } = require('../services/metaTrackingService');

/**
 * Public endpoint to fetch active tracking configuration for storefront
 * Strictly excludes secrets and tokens!
 */
exports.getPublicTrackingConfig = async (req, res) => {
  try {
    const settings = await MetaTrackingSettings.findOne({ isSingleton: true }).lean();
    if (!settings || !settings.pixelEnabled || !settings.pixelId) {
      return res.status(200).json({
        success: true,
        data: {
          enabled: false,
          pixelId: '',
          requireConsent: settings?.requireConsent || false,
          eventTracking: settings?.eventTracking || {},
          purchaseStrategy: settings?.purchaseStrategy || 'order_created'
        }
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        enabled: settings.pixelEnabled,
        pixelId: settings.pixelId,
        capiEnabled: settings.capiEnabled && !!settings.encryptedAccessToken,
        requireConsent: settings.requireConsent,
        eventTracking: settings.eventTracking,
        purchaseStrategy: settings.purchaseStrategy,
        domain: settings.domain
      }
    });
  } catch (err) {
    console.error('getPublicTrackingConfig error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch tracking configuration' });
  }
};

/**
 * Records a client-side browser event in the transmission log for audit & deduplication
 */
exports.logBrowserEvent = async (req, res) => {
  try {
    const { eventName, eventId, orderNumber, value, currency, eventSourceUrl } = req.body;
    if (!eventName || !eventId) {
      return res.status(400).json({ success: false, message: 'eventName and eventId required' });
    }

    await TrackingEventLog.create({
      eventName,
      eventId,
      source: 'browser_pixel',
      status: 'sent',
      orderNumber: orderNumber || null,
      value: value || 0,
      currency: currency || 'BDT',
      eventSourceUrl: eventSourceUrl || ''
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('logBrowserEvent error:', err);
    return res.status(500).json({ success: false, message: 'Failed to log event' });
  }
};

/**
 * Admin: Get complete tracking configuration
 */
exports.getAdminTrackingSettings = async (req, res) => {
  try {
    let settings = await MetaTrackingSettings.findOne({ isSingleton: true });
    if (!settings) {
      settings = await MetaTrackingSettings.create({ isSingleton: true });
    }

    return res.status(200).json({
      success: true,
      data: {
        pixelEnabled: settings.pixelEnabled,
        pixelId: settings.pixelId,
        domain: settings.domain,
        eventTracking: settings.eventTracking,
        capiEnabled: settings.capiEnabled,
        datasetId: settings.datasetId,
        hasAccessToken: !!settings.encryptedAccessToken,
        testEventCode: settings.testEventCode,
        purchaseStrategy: settings.purchaseStrategy,
        requireConsent: settings.requireConsent,
        disableDevTraffic: settings.disableDevTraffic,
        lastUpdatedBy: settings.lastUpdatedBy,
        updatedAt: settings.updatedAt,
        lastTestConnectionAt: settings.lastTestConnectionAt,
        lastTestConnectionStatus: settings.lastTestConnectionStatus,
        lastTestConnectionMessage: settings.lastTestConnectionMessage,
        lastSuccessfulEventAt: settings.lastSuccessfulEventAt,
        lastFailedEventAt: settings.lastFailedEventAt,
        lastErrorMessage: settings.lastErrorMessage
      }
    });
  } catch (err) {
    console.error('getAdminTrackingSettings error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load tracking settings' });
  }
};

/**
 * Admin: Update tracking configuration
 */
exports.updateAdminTrackingSettings = async (req, res) => {
  try {
    const {
      pixelEnabled,
      pixelId,
      domain,
      eventTracking,
      capiEnabled,
      datasetId,
      accessToken,
      testEventCode,
      purchaseStrategy,
      requireConsent,
      disableDevTraffic
    } = req.body;

    let settings = await MetaTrackingSettings.findOne({ isSingleton: true });
    if (!settings) {
      settings = new MetaTrackingSettings({ isSingleton: true });
    }

    // Validate pixel ID if enabling
    if (pixelEnabled) {
      if (!pixelId || !/^\d{8,25}$/.test(String(pixelId).trim())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid Meta Pixel / Dataset ID. Pixel ID must be 8 to 25 numeric digits.'
        });
      }
    }

    settings.pixelEnabled = Boolean(pixelEnabled);
    if (pixelId !== undefined) settings.pixelId = String(pixelId).trim();
    if (domain !== undefined) settings.domain = String(domain).trim();
    if (eventTracking !== undefined) settings.eventTracking = eventTracking;
    if (purchaseStrategy !== undefined) settings.purchaseStrategy = purchaseStrategy;
    if (requireConsent !== undefined) settings.requireConsent = Boolean(requireConsent);
    if (disableDevTraffic !== undefined) settings.disableDevTraffic = Boolean(disableDevTraffic);

    // Conversions API updates
    if (capiEnabled !== undefined) settings.capiEnabled = Boolean(capiEnabled);
    if (datasetId !== undefined) settings.datasetId = String(datasetId).trim();
    if (testEventCode !== undefined) settings.testEventCode = String(testEventCode).trim();

    // Secure token handling
    if (accessToken && typeof accessToken === 'string' && accessToken.trim()) {
      settings.encryptedAccessToken = encryptSecret(accessToken.trim());
    }

    settings.lastUpdatedBy = req.user?.username || req.user?.name || 'Administrator';
    await settings.save();

    // Log in audit activity history
    await ActivityLog.create({
      userId: req.user?._id || null,
      userName: req.user?.username || req.user?.name || 'Admin',
      action: 'UPDATE_TRACKING_CONFIG',
      module: 'marketing',
      description: `Updated Meta Pixel and Conversions API settings (Pixel: ${settings.pixelEnabled ? 'Enabled' : 'Disabled'}, CAPI: ${settings.capiEnabled ? 'Enabled' : 'Disabled'})`
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Tracking settings saved successfully',
      data: {
        pixelEnabled: settings.pixelEnabled,
        pixelId: settings.pixelId,
        capiEnabled: settings.capiEnabled,
        hasAccessToken: !!settings.encryptedAccessToken
      }
    });
  } catch (err) {
    console.error('updateAdminTrackingSettings error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update tracking settings' });
  }
};

/**
 * Admin: Test Conversions API connection with Meta
 */
exports.testCapiConnectionEndpoint = async (req, res) => {
  try {
    const settings = await MetaTrackingSettings.findOne({ isSingleton: true });
    if (!settings) {
      return res.status(400).json({ success: false, message: 'Tracking settings not found' });
    }

    const datasetId = req.body.datasetId || settings.datasetId || settings.pixelId;
    let accessToken = req.body.accessToken;
    if (!accessToken && settings.encryptedAccessToken) {
      accessToken = decryptSecret(settings.encryptedAccessToken);
    }

    if (!datasetId || !accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Dataset ID and Access Token must be provided to test Conversions API.'
      });
    }

    const testEventCode = req.body.testEventCode || settings.testEventCode || '';
    const result = await testCapiConnection({ datasetId, accessToken, testEventCode });

    settings.lastTestConnectionAt = new Date();
    settings.lastTestConnectionStatus = result.success ? 'success' : 'failed';
    settings.lastTestConnectionMessage = result.message;
    await settings.save();

    return res.status(200).json({
      success: result.success,
      message: result.message,
      data: result.data
    });
  } catch (err) {
    console.error('testCapiConnectionEndpoint error:', err);
    return res.status(500).json({ success: false, message: 'Test execution failed: ' + err.message });
  }
};

/**
 * Admin: Overview statistics
 */
exports.getTrackingStats = async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    let startDate = new Date();
    if (range === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (range === '7d') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (range === '30d') {
      startDate.setDate(startDate.getDate() - 30);
    } else if (req.query.from) {
      startDate = new Date(req.query.from);
    }

    const matchQuery = { createdAt: { $gte: startDate } };

    const eventCounts = await TrackingEventLog.aggregate([
      { $match: matchQuery },
      { $group: { _id: '$eventName', count: { $sum: 1 } } }
    ]);

    const sourceCounts = await TrackingEventLog.aggregate([
      { $match: matchQuery },
      { $group: { _id: { source: '$source', status: '$status' }, count: { $sum: 1 } } }
    ]);

    const countsMap = {};
    eventCounts.forEach(e => { countsMap[e._id] = e.count; });

    let browserTotal = 0;
    let capiAccepted = 0;
    let capiFailed = 0;

    sourceCounts.forEach(s => {
      if (s._id.source === 'browser_pixel') browserTotal += s.count;
      if (s._id.source === 'server_capi' && s._id.status === 'accepted') capiAccepted += s.count;
      if (s._id.source === 'server_capi' && s._id.status === 'failed') capiFailed += s.count;
    });

    return res.status(200).json({
      success: true,
      data: {
        pageViews: countsMap['PageView'] || 0,
        viewContent: countsMap['ViewContent'] || 0,
        addToCart: countsMap['AddToCart'] || 0,
        initiateCheckout: countsMap['InitiateCheckout'] || 0,
        purchase: countsMap['Purchase'] || 0,
        orderPlaced: countsMap['OrderPlaced'] || 0,
        contact: countsMap['Contact'] || 0,
        browserTotal,
        capiAccepted,
        capiFailed
      }
    });
  } catch (err) {
    console.error('getTrackingStats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to aggregate tracking statistics' });
  }
};

/**
 * Admin: Paginated event history logs
 */
exports.getTrackingEventLogs = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(5, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.eventName && req.query.eventName !== 'all') {
      query.eventName = req.query.eventName;
    }
    if (req.query.source && req.query.source !== 'all') {
      query.source = req.query.source;
    }
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    const [logs, total] = await Promise.all([
      TrackingEventLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      TrackingEventLog.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('getTrackingEventLogs error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load tracking logs' });
  }
};
