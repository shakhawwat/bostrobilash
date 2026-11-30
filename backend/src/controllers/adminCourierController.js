/**
 * Bostrobilash (বস্ত্রবিলাস) — Admin Courier Controller
 * Handles administrative API endpoints for multi-courier management.
 */

const courierService = require('../integrations/courier/courier.service');
const { CourierShipment, CourierEvent, Order } = require('../models');

// 1. Provider Registry
exports.getProviders = async (req, res) => {
  try {
    const providers = courierService.getAvailableProviders();
    res.json({ success: true, data: providers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Integrations List & CRUD
exports.getIntegrations = async (req, res) => {
  try {
    const integrations = await courierService.listIntegrations();
    res.json({ success: true, data: integrations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createIntegration = async (req, res) => {
  try {
    const {
      provider,
      accountName,
      credentials,
      settings,
      environment,
      isDefault,
      isActive
    } = req.body;

    const integration = await courierService.saveIntegration({
      provider,
      accountName,
      credentials,
      settings,
      environment,
      isDefault,
      isActive,
      userId: req.admin?._id,
      userIp: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Courier account connected successfully.',
      data: integration
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateIntegration = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await courierService.updateIntegration(id, req.body, req.admin?._id, req.ip);
    res.json({
      success: true,
      message: 'Courier account updated successfully.',
      data: updated
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.disconnectIntegration = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await courierService.disconnectIntegration(id, req.admin?._id, req.ip);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 3. Connection Testing
exports.testConnection = async (req, res) => {
  try {
    const { provider, credentials, environment } = req.body;
    const result = await courierService.testConnection({ provider, credentials, environment });
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.testSavedIntegration = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await courierService.testSavedIntegration(id, req.admin?._id, req.ip);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 4. Dashboard Stats
exports.getDashboardStats = async (req, res) => {
  try {
    const stats = await courierService.getDashboardStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Shipments List
exports.getShipments = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 15;
    const { status, provider, search, startDate, endDate } = req.query;

    const query = {};
    if (status && status !== 'all') query.internalStatus = status;
    if (provider && provider !== 'all') query.provider = provider;
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search.trim(), $options: 'i' } },
        { consignmentId: { $regex: search.trim(), $options: 'i' } },
        { trackingCode: { $regex: search.trim(), $options: 'i' } },
        { recipientName: { $regex: search.trim(), $options: 'i' } },
        { recipientPhone: { $regex: search.trim(), $options: 'i' } }
      ];
    }
    if (startDate || endDate) {
      query.dispatchedAt = {};
      if (startDate) query.dispatchedAt.$gte = new Date(startDate);
      if (endDate) query.dispatchedAt.$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
    }

    const total = await CourierShipment.countDocuments(query);
    const shipments = await CourierShipment.find(query)
      .sort({ dispatchedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('orderId', 'orderNumber customerName customerPhone totalAmount orderStatus')
      .populate('courierIntegrationId', 'accountName provider')
      .lean();

    res.json({
      success: true,
      data: {
        shipments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Manual Status Sync
exports.syncShipment = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await courierService.syncShipmentStatus(id, req.admin?._id, req.ip);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 7. Order Dispatch
exports.dispatchOrder = async (req, res) => {
  try {
    const { orderId, courierIntegrationId, specificOptions } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required.' });
    }

    const result = await courierService.dispatchOrder({
      orderId,
      courierIntegrationId,
      specificOptions: specificOptions || {},
      userId: req.admin?._id,
      userIp: req.ip
    });

    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 8. Bulk Dispatch
exports.bulkDispatch = async (req, res) => {
  try {
    const { orderIds, courierIntegrationId, commonOptions } = req.body;
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Array of Order IDs is required.' });
    }

    const result = await courierService.bulkDispatchOrders({
      orderIds,
      courierIntegrationId,
      commonOptions: commonOptions || {},
      userId: req.admin?._id,
      userIp: req.ip
    });

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 8b. Reconcile Uncertain Attempt
exports.reconcileDispatch = async (req, res) => {
  try {
    const { orderId, action, consignmentId, trackingCode, note } = req.body;
    if (!orderId || !action) {
      return res.status(400).json({ success: false, message: 'Order ID and action are required.' });
    }

    const result = await courierService.reconcileDispatchAttempt({
      orderId,
      action,
      consignmentId,
      trackingCode,
      note,
      userId: req.admin?._id,
      userIp: req.ip
    });

    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 9. Activity Logs
exports.getActivityLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;

    const total = await CourierEvent.countDocuments();
    const logs = await CourierEvent.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('performedBy', 'name email')
      .lean();

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 10. Provider-Specific Helpers (Pathao Store, City, Zone, Area, Rate)
exports.getPathaoMetadata = async (req, res) => {
  try {
    const { integrationId, type, parentId } = req.query;
    const { CourierIntegration } = require('../models');
    const integration = await CourierIntegration.findById(integrationId);
    if (!integration) throw new Error('Courier account not found.');

    const adapter = courierService.getAdapter(integration.provider);
    const credentials = courierService.getDecryptedCredentials(integration);
    const tokens = courierService.getDecryptedTokens(integration);

    let result = [];
    if (type === 'stores') {
      result = await adapter.getStores(credentials, tokens, integration.environment);
    } else if (type === 'cities') {
      result = await adapter.getCities(credentials, tokens, integration.environment);
    } else if (type === 'zones') {
      result = await adapter.getZones(credentials, tokens, parentId, integration.environment);
    } else if (type === 'areas') {
      result = await adapter.getAreas(credentials, tokens, parentId, integration.environment);
    }

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
