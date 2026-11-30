/**
 * Bostrobilash (বস্ত্রবিলাস) — Central Courier Service
 * High-level orchestration for courier integrations, secure credential handling,
 * atomic dispatch reservation, duplicate protection, tracking synchronization, and dashboard metrics.
 */

const {
  CourierIntegration,
  CourierShipment,
  CourierEvent,
  CourierDispatchAttempt,
  Order,
  FinancialAccount
} = require('../../models');
const { COURIER_PROVIDERS, getAllProviders, getProviderById } = require('./courier.registry');
const { encrypt, decrypt, maskCredentials, isEncryptionConfigured } = require('./courier.security');
const { normalizeCourierStatus, INTERNAL_STATUSES } = require('./courier.status');
const { transitionOrderStatus } = require('../../services/orderStateService');

// Provider Adapter Imports
const PathaoCourierProvider = require('./providers/pathao.provider');
const SteadfastCourierProvider = require('./providers/steadfast.provider');
const RedxCourierProvider = require('./providers/redx.provider');
const ECourierProvider = require('./providers/ecourier.provider');
const { PaperflyProvider, CarryBeeProvider } = require('./providers/paperfly.provider');
const ManualCourierProvider = require('./providers/manual.provider');

class CourierService {
  constructor() {
    this.adapters = {
      pathao: new PathaoCourierProvider(),
      steadfast: new SteadfastCourierProvider(),
      redx: new RedxCourierProvider(),
      ecourier: new ECourierProvider(),
      paperfly: new PaperflyProvider(),
      carrybee: new CarryBeeProvider()
    };
  }

  /**
   * Returns instance of provider adapter.
   * @param {string} providerId
   */
  getAdapter(providerId) {
    if (this.adapters[providerId]) {
      return this.adapters[providerId];
    }
    // Fallback to manual adapter for Sundarban, SA Paribahan, Delivery Tiger, Custom
    return new ManualCourierProvider(providerId);
  }

  /**
   * Returns all available providers definitions.
   */
  getAvailableProviders() {
    return getAllProviders();
  }

  /**
   * Tests connection with provider using provided credentials.
   */
  async testConnection({ provider, credentials, environment = 'production' }) {
    const adapter = this.getAdapter(provider);
    if (!adapter) {
      throw new Error(`Unsupported courier provider: ${provider}`);
    }

    try {
      const result = await adapter.testConnection(credentials, environment);
      return {
        success: true,
        message: result.message || 'Connection verified successfully.',
        data: result
      };
    } catch (err) {
      return {
        success: false,
        message: err.message || 'Connection test failed.',
        error: err.data || err.message
      };
    }
  }

  /**
   * Saves and connects a new or existing courier integration.
   */
  async saveIntegration({
    provider,
    accountName,
    credentials,
    settings = {},
    environment = 'production',
    isDefault = false,
    isActive = true,
    userId = null,
    userIp = ''
  }) {
    if (!isEncryptionConfigured()) {
      throw new Error(
        'Cannot save courier credentials: COURIER_ENCRYPTION_KEY is missing or invalid. Configure a valid 256-bit encryption key in backend environment.'
      );
    }

    const providerDef = getProviderById(provider);
    if (!providerDef) {
      throw new Error(`Invalid courier provider: ${provider}`);
    }

    const adapter = this.getAdapter(provider);
    adapter.validateCredentials(credentials);

    // Test connection if direct API is supported
    let connectionStatus = 'connected';
    let lastConnectionError = '';
    let tokenInfo = null;
    let initialMetadata = {};

    if (providerDef.isDirectApiSupported && providerDef.capabilities.canTestConnection) {
      try {
        const testRes = await adapter.testConnection(credentials, environment);
        if (testRes.tokenInfo) {
          tokenInfo = testRes.tokenInfo;
        }
        if (testRes.stores) {
          initialMetadata.stores = testRes.stores;
        }
        if (testRes.balance !== undefined) {
          initialMetadata.balance = testRes.balance;
        }
      } catch (err) {
        connectionStatus = 'failed';
        lastConnectionError = err.message;
      }
    } else {
      connectionStatus = 'connected';
    }

    // Encrypt credentials
    const credentialsEncrypted = encrypt(credentials);
    const tokensEncrypted = tokenInfo ? encrypt(tokenInfo) : null;

    // If marked default, unset any previous defaults for this provider
    if (isDefault) {
      await CourierIntegration.updateMany({ isDefault: true }, { $set: { isDefault: false } });
    }

    const integration = await CourierIntegration.create({
      provider,
      accountName: accountName || `${providerDef.name} Account`,
      environment,
      credentialsEncrypted,
      tokensEncrypted,
      settings,
      connectionStatus,
      isActive,
      isDefault,
      lastConnectionTestAt: new Date(),
      lastConnectionError,
      metadata: initialMetadata,
      createdBy: userId,
      updatedBy: userId
    });

    // Audit Event
    await CourierEvent.create({
      type: 'account_updated',
      provider,
      courierIntegrationId: integration._id,
      status: connectionStatus === 'connected' ? 'success' : 'failure',
      message: `Courier account "${integration.accountName}" connected (${connectionStatus}).`,
      performedBy: userId,
      ipAddress: userIp
    });

    return this.sanitizeIntegration(integration);
  }

  /**
   * Updates an existing courier account.
   */
  async updateIntegration(id, updates, userId = null, userIp = '') {
    const integration = await CourierIntegration.findById(id);
    if (!integration) {
      throw new Error('Courier integration account not found.');
    }

    if (updates.accountName) integration.accountName = updates.accountName;
    if (updates.settings) integration.settings = { ...integration.settings, ...updates.settings };
    if (updates.environment) integration.environment = updates.environment;
    if (typeof updates.isActive === 'boolean') integration.isActive = updates.isActive;

    if (updates.isDefault) {
      await CourierIntegration.updateMany({ _id: { $ne: id }, isDefault: true }, { $set: { isDefault: false } });
      integration.isDefault = true;
    }

    // If new credentials were provided
    if (updates.credentials && Object.keys(updates.credentials).length > 0) {
      if (!isEncryptionConfigured()) {
        throw new Error(
          'Cannot update credentials: COURIER_ENCRYPTION_KEY is missing or invalid in backend environment.'
        );
      }

      const adapter = this.getAdapter(integration.provider);
      adapter.validateCredentials(updates.credentials);
      integration.credentialsEncrypted = encrypt(updates.credentials);

      // Re-test connection
      try {
        const testRes = await adapter.testConnection(updates.credentials, integration.environment);
        integration.connectionStatus = 'connected';
        integration.lastConnectionError = '';
        integration.lastConnectionTestAt = new Date();
        if (testRes.tokenInfo) {
          integration.tokensEncrypted = encrypt(testRes.tokenInfo);
        }
      } catch (err) {
        integration.connectionStatus = 'failed';
        integration.lastConnectionError = err.message;
        integration.lastConnectionTestAt = new Date();
      }
    }

    integration.updatedBy = userId;
    await integration.save();

    await CourierEvent.create({
      type: 'account_updated',
      provider: integration.provider,
      courierIntegrationId: integration._id,
      status: 'info',
      message: `Courier account "${integration.accountName}" updated.`,
      performedBy: userId,
      ipAddress: userIp
    });

    return this.sanitizeIntegration(integration);
  }

  /**
   * Disconnects / Disables an integration safely preserving shipments and history.
   */
  async disconnectIntegration(id, userId = null, userIp = '') {
    const integration = await CourierIntegration.findById(id);
    if (!integration) {
      throw new Error('Courier integration account not found.');
    }

    integration.isActive = false;
    integration.connectionStatus = 'disconnected';
    integration.isDefault = false;
    integration.updatedBy = userId;
    await integration.save();

    await CourierEvent.create({
      type: 'account_updated',
      provider: integration.provider,
      courierIntegrationId: integration._id,
      status: 'warning',
      message: `Courier account "${integration.accountName}" disconnected. History preserved.`,
      performedBy: userId,
      ipAddress: userIp
    });

    return { success: true, message: 'Courier account disconnected successfully.' };
  }

  /**
   * Lists all configured courier integrations with masked credentials and shipment counts.
   */
  async listIntegrations() {
    const integrations = await CourierIntegration.find().sort({ isDefault: -1, createdAt: -1 }).lean();

    const results = await Promise.all(
      integrations.map(async (acc) => {
        const shipmentCount = await CourierShipment.countDocuments({ courierIntegrationId: acc._id });
        const providerDef = getProviderById(acc.provider);
        return {
          ...this.sanitizeIntegration(acc),
          shipmentCount,
          providerDetails: providerDef
        };
      })
    );

    return results;
  }

  /**
   * Decrypts credentials for internal backend use only.
   */
  getDecryptedCredentials(integration) {
    if (!integration.credentialsEncrypted) {
      throw new Error('No encrypted credentials found on integration record.');
    }
    return decrypt(integration.credentialsEncrypted, true);
  }

  /**
   * Decrypts tokens for internal backend use.
   */
  getDecryptedTokens(integration) {
    if (!integration.tokensEncrypted) return null;
    return decrypt(integration.tokensEncrypted, true);
  }

  /**
   * Re-tests connection for an existing saved integration.
   */
  async testSavedIntegration(id, userId = null, userIp = '') {
    const integration = await CourierIntegration.findById(id);
    if (!integration) throw new Error('Courier account not found.');

    const credentials = this.getDecryptedCredentials(integration);
    const adapter = this.getAdapter(integration.provider);

    try {
      const result = await adapter.testConnection(credentials, integration.environment);
      integration.connectionStatus = 'connected';
      integration.lastConnectionTestAt = new Date();
      integration.lastConnectionError = '';
      if (result.tokenInfo) {
        integration.tokensEncrypted = encrypt(result.tokenInfo);
      }
      if (result.stores) {
        integration.metadata = { ...(integration.metadata || {}), stores: result.stores };
      }
      if (result.balance !== undefined) {
        integration.metadata = { ...(integration.metadata || {}), balance: result.balance };
      }
      await integration.save();

      await CourierEvent.create({
        type: 'connection_test',
        provider: integration.provider,
        courierIntegrationId: integration._id,
        status: 'success',
        message: `Connection re-tested successfully for ${integration.accountName}.`,
        performedBy: userId,
        ipAddress: userIp
      });

      return { success: true, message: result.message || 'Connection verified successfully.', data: result };
    } catch (err) {
      integration.connectionStatus = 'failed';
      integration.lastConnectionTestAt = new Date();
      integration.lastConnectionError = err.message;
      await integration.save();

      await CourierEvent.create({
        type: 'connection_test',
        provider: integration.provider,
        courierIntegrationId: integration._id,
        status: 'failure',
        message: `Connection test failed for ${integration.accountName}: ${err.message}`,
        performedBy: userId,
        ipAddress: userIp
      });

      return { success: false, message: err.message };
    }
  }

  /**
   * Dispatches a single order to the selected courier.
   * Enforces Atomic Database-Backed Dispatch Reservation and Duplicate Protection (Section 3).
   */
  async dispatchOrder({ orderId, courierIntegrationId, specificOptions = {}, userId = null, userIp = '' }) {
    // 1. Fetch and validate Order
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found.');
    }

    if (['cancelled', 'returned', 'delivered'].includes(order.orderStatus)) {
      throw new Error(`Cannot dispatch an order with status: ${order.orderStatus}`);
    }

    // 2. Check for existing UNCERTAIN dispatch attempt requiring reconciliation
    const uncertainAttempt = await CourierDispatchAttempt.findOne({
      orderId: order._id,
      status: 'uncertain'
    });

    if (uncertainAttempt) {
      throw new Error(
        `Order ${order.orderNumber} has an UNCERTAIN courier booking from a previous attempt (${uncertainAttempt.merchantShipmentRef}). A courier API timeout occurred; reconciliation is required before any further dispatch attempt.`
      );
    }

    // 3. Fetch Courier Integration
    let integration = null;
    if (courierIntegrationId) {
      integration = await CourierIntegration.findById(courierIntegrationId);
    } else {
      integration = await CourierIntegration.findOne({ isDefault: true, isActive: true });
    }

    if (!integration || !integration.isActive) {
      throw new Error('Selected courier account is inactive or not found.');
    }

    // 4. ATOMIC DISPATCH RESERVATION
    // Acquire a database-backed reservation before making any outbound HTTP API call.
    // MongoDB's unique partial index on orderId ({ status: { $in: ['reserved', 'booking', 'completed', 'uncertain'] } })
    // guarantees that concurrent requests across multiple Node.js processes cannot both reserve.
    const prevCount = await CourierDispatchAttempt.countDocuments({ orderId: order._id });
    const attemptNumber = prevCount + 1;
    const merchantShipmentRef = `${order.orderNumber}-D${attemptNumber}-${Date.now().toString(36).toUpperCase()}`;

    const combinedOptions = {
      ...(integration.settings || {}),
      ...specificOptions
    };

    let attempt = null;
    try {
      attempt = await CourierDispatchAttempt.create({
        orderId: order._id,
        orderNumber: order.orderNumber,
        courierIntegrationId: integration._id,
        provider: integration.provider,
        merchantShipmentRef,
        status: 'reserved',
        attemptNumber,
        lockedAt: new Date(),
        dispatchPayload: combinedOptions,
        createdBy: userId
      });
    } catch (err) {
      if (err.code === 11000 || err.message.includes('duplicate key') || err.message.includes('E11000')) {
        throw new Error(
          `Concurrent dispatch conflict: Order ${order.orderNumber} is already currently being booked or has been dispatched. Duplicate dispatch prevented.`
        );
      }
      throw err;
    }

    // 5. Update attempt status to 'booking'
    attempt.status = 'booking';
    await attempt.save();

    // 6. Decrypt credentials & tokens
    const credentials = this.getDecryptedCredentials(integration);
    let tokens = this.getDecryptedTokens(integration);
    const adapter = this.getAdapter(integration.provider);

    // 7. Execute Booking via Adapter with Timeout / Ambiguity Handling
    let bookingResult = null;
    try {
      bookingResult = await adapter.createShipment(
        credentials,
        tokens,
        order,
        combinedOptions,
        integration.environment
      );
    } catch (err) {
      const isTimeoutOrAmbiguous =
        err.code === 'ETIMEDOUT' ||
        err.name === 'AbortError' ||
        (err.message && (err.message.includes('timed out') || err.message.includes('timeout') || err.message.includes('ETIMEDOUT'))) ||
        err.status === 504 ||
        err.status === 502;

      if (isTimeoutOrAmbiguous) {
        // Mark attempt as uncertain: courier may have accepted the parcel!
        attempt.status = 'uncertain';
        attempt.error = err.message;
        await attempt.save();

        await CourierEvent.create({
          type: 'error',
          provider: integration.provider,
          courierIntegrationId: integration._id,
          orderId: order._id,
          status: 'warning',
          message: `Ambiguous dispatch timeout for order ${order.orderNumber}. Marked UNCERTAIN (ref: ${merchantShipmentRef}).`,
          details: { error: err.message, options: combinedOptions },
          performedBy: userId,
          ipAddress: userIp
        });

        throw new Error(
          `Courier dispatch timed out or received an ambiguous response. Booking status is UNCERTAIN. The courier may have accepted the parcel. Reconciliation is required before retry.`
        );
      } else {
        // Explicit client/API rejection (non-ambiguous)
        attempt.status = 'failed';
        attempt.error = err.message;
        await attempt.save();

        await CourierEvent.create({
          type: 'error',
          provider: integration.provider,
          courierIntegrationId: integration._id,
          orderId: order._id,
          status: 'failure',
          message: `Dispatch failed for order ${order.orderNumber}: ${err.message}`,
          details: { error: err.message, options: combinedOptions },
          performedBy: userId,
          ipAddress: userIp
        });

        throw new Error(`Courier dispatch failed: ${err.message}`);
      }
    }

    // 8. Save CourierShipment record
    let shipment = null;
    const codAmount = Number(
      specificOptions.codAmount !== undefined ? specificOptions.codAmount : order.outstandingAmount || order.totalAmount || 0
    );
    const parcelWeight = Number(specificOptions.weight || 0.5);

    try {
      shipment = await CourierShipment.create({
        orderId: order._id,
        orderNumber: order.orderNumber,
        courierIntegrationId: integration._id,
        provider: integration.provider,
        merchantAccountName: integration.accountName,
        consignmentId: bookingResult.consignmentId || '',
        trackingCode: bookingResult.trackingCode || '',
        trackingUrl: bookingResult.trackingUrl || '',
        internalStatus: bookingResult.internalStatus || INTERNAL_STATUSES.DISPATCHED,
        providerStatus: bookingResult.rawStatus || 'booked',
        parcelWeight,
        codAmount,
        courierCharge: bookingResult.deliveryFee || 0,
        recipientName: specificOptions.recipientName || order.customerName,
        recipientPhone: specificOptions.recipientPhone || order.customerPhone,
        recipientAddress: specificOptions.recipientAddress || order.deliveryAddress?.fullAddress || '',
        dispatchedAt: new Date(),
        statusHistory: [
          {
            status: bookingResult.internalStatus || INTERNAL_STATUSES.DISPATCHED,
            providerStatus: bookingResult.rawStatus || 'booked',
            note: `Dispatched via ${integration.accountName}`,
            timestamp: new Date()
          }
        ],
        dispatchPayload: bookingResult.payload || {},
        dispatchResponse: bookingResult.rawResponse || {},
        createdBy: userId
      });
    } catch (persistErr) {
      // Courier accepted booking, but local shipment save failed: mark attempt UNCERTAIN so admin reconciles!
      attempt.status = 'uncertain';
      attempt.error = `Provider accepted booking (consignment: ${bookingResult?.consignmentId}), but local shipment save failed: ${persistErr.message}`;
      await attempt.save();

      throw new Error(
        `Critical: Courier accepted booking (Consignment: ${bookingResult?.consignmentId}), but local database persistence failed. Order marked UNCERTAIN for reconciliation.`
      );
    }

    // 9. Update attempt to completed
    attempt.status = 'completed';
    attempt.shipmentId = shipment._id;
    attempt.consignmentId = shipment.consignmentId;
    attempt.trackingCode = shipment.trackingCode;
    attempt.completedAt = new Date();
    attempt.rawResponse = bookingResult.rawResponse || {};
    await attempt.save();

    // 10. Update existing Order safely using state transition service
    const updatedOrder = await transitionOrderStatus({
      orderOrId: order,
      newStatus: 'shipped',
      note: `Order handed over to ${integration.accountName} (${shipment.consignmentId || shipment.trackingCode}).`,
      adminUser: userId,
      courierInfo: {
        provider: integration.provider,
        consignmentId: shipment.consignmentId,
        trackingNumber: shipment.trackingCode,
        trackingUrl: shipment.trackingUrl,
        shippingCost: shipment.courierCharge,
        deliveryStatus: shipment.providerStatus
      }
    });

    // 11. Record audit event
    await CourierEvent.create({
      type: 'shipment_created',
      provider: integration.provider,
      courierIntegrationId: integration._id,
      orderId: order._id,
      shipmentId: shipment._id,
      status: 'success',
      message: `Order ${order.orderNumber} successfully booked with ${integration.accountName}. Consignment: ${shipment.consignmentId}`,
      performedBy: userId,
      ipAddress: userIp
    });

    return {
      success: true,
      message: `Order successfully booked with ${integration.accountName}.`,
      shipment,
      order: updatedOrder,
      attempt
    };
  }

  /**
   * Reconciles an uncertain dispatch attempt (Section 3).
   */
  async reconcileDispatchAttempt({ orderId, action, consignmentId, trackingCode, note = '', userId = null, userIp = '' }) {
    const attempt = await CourierDispatchAttempt.findOne({ orderId, status: 'uncertain' });
    if (!attempt) {
      throw new Error('No uncertain dispatch attempt found for this order.');
    }

    const order = await Order.findById(orderId);
    if (!order) throw new Error('Order not found.');

    if (action === 'confirm_booking') {
      const cid = consignmentId || attempt.consignmentId;
      if (!cid) {
        throw new Error('A valid Consignment ID is required to confirm booking.');
      }

      const shipment = await CourierShipment.create({
        orderId: order._id,
        orderNumber: order.orderNumber,
        courierIntegrationId: attempt.courierIntegrationId,
        provider: attempt.provider,
        consignmentId: cid,
        trackingCode: trackingCode || cid,
        internalStatus: INTERNAL_STATUSES.DISPATCHED,
        providerStatus: 'reconciled_booked',
        dispatchedAt: new Date(),
        statusHistory: [{ status: INTERNAL_STATUSES.DISPATCHED, note: `Reconciled manually by Admin: ${note}` }],
        createdBy: userId
      });

      attempt.status = 'completed';
      attempt.shipmentId = shipment._id;
      attempt.consignmentId = cid;
      attempt.reconciled = true;
      attempt.reconciledAt = new Date();
      attempt.reconciledBy = userId;
      attempt.reconciliationNote = note;
      await attempt.save();

      await transitionOrderStatus({
        orderOrId: order,
        newStatus: 'shipped',
        note: `Order marked shipped after reconciliation (${cid}). ${note}`,
        adminUser: userId,
        courierInfo: {
          provider: attempt.provider,
          consignmentId: cid,
          trackingNumber: trackingCode || cid,
          deliveryStatus: 'reconciled_booked'
        }
      });

      return { success: true, message: 'Dispatch attempt reconciled and order marked shipped.', shipment };
    } else if (action === 'mark_failed') {
      attempt.status = 'failed';
      attempt.reconciled = true;
      attempt.reconciledAt = new Date();
      attempt.reconciledBy = userId;
      attempt.reconciliationNote = note;
      await attempt.save();

      return { success: true, message: 'Uncertain dispatch attempt marked failed. Order can now be re-booked.' };
    } else {
      throw new Error(`Invalid reconciliation action: ${action}. Expected 'confirm_booking' or 'mark_failed'.`);
    }
  }

  /**
   * Bulk Dispatch orders.
   */
  async bulkDispatchOrders({ orderIds, courierIntegrationId, commonOptions = {}, userId = null, userIp = '' }) {
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      throw new Error('Please select at least one order for bulk dispatch.');
    }

    const results = {
      total: orderIds.length,
      successful: [],
      failed: [],
      skipped: []
    };

    for (const orderId of orderIds) {
      try {
        const order = await Order.findById(orderId);
        if (!order) {
          results.failed.push({ orderId, reason: 'Order not found' });
          continue;
        }

        const dispatchRes = await this.dispatchOrder({
          orderId: order._id,
          courierIntegrationId,
          specificOptions: commonOptions,
          userId,
          userIp
        });

        results.successful.push({
          orderId,
          orderNumber: order.orderNumber,
          consignmentId: dispatchRes.shipment.consignmentId
        });
      } catch (err) {
        if (err.message.includes('already') || err.message.includes('conflict')) {
          results.skipped.push({
            orderId,
            reason: err.message
          });
        } else {
          results.failed.push({
            orderId,
            reason: err.message
          });
        }
      }
    }

    // Log bulk dispatch event
    await CourierEvent.create({
      type: 'bulk_shipment',
      status: results.failed.length === 0 ? 'success' : 'warning',
      message: `Bulk dispatch completed: ${results.successful.length} successful, ${results.failed.length} failed, ${results.skipped.length} skipped.`,
      details: results,
      performedBy: userId,
      ipAddress: userIp
    });

    return results;
  }

  /**
   * Synchronizes status of an active shipment using state transition service.
   */
  async syncShipmentStatus(shipmentId, userId = null, userIp = '') {
    const shipment = await CourierShipment.findById(shipmentId).populate('orderId courierIntegrationId');
    if (!shipment) throw new Error('Shipment not found.');

    const integration = shipment.courierIntegrationId || (await CourierIntegration.findById(shipment.courierIntegrationId));
    if (!integration) throw new Error('Courier integration account not found.');

    const adapter = this.getAdapter(shipment.provider);
    const credentials = this.getDecryptedCredentials(integration);
    const tokens = this.getDecryptedTokens(integration);

    const identifier = shipment.consignmentId || shipment.trackingCode || shipment.orderNumber;
    const statusResult = await adapter.getShipmentStatus(credentials, tokens, identifier, integration.environment);

    const oldStatus = shipment.internalStatus;
    const newStatus = statusResult.internalStatus;

    shipment.internalStatus = newStatus;
    shipment.providerStatus = statusResult.rawStatus;
    shipment.lastSyncAt = new Date();

    if (newStatus === INTERNAL_STATUSES.DELIVERED && !shipment.deliveredAt) {
      shipment.deliveredAt = new Date();
    } else if (newStatus === INTERNAL_STATUSES.RETURNED && !shipment.returnedAt) {
      shipment.returnedAt = new Date();
    }

    shipment.statusHistory.push({
      status: newStatus,
      providerStatus: statusResult.rawStatus,
      note: `Status synchronized: ${statusResult.rawStatus}`,
      timestamp: new Date()
    });

    await shipment.save();

    // Update internal Order status safely with inventory consistency
    if (shipment.orderId) {
      const order = await Order.findById(shipment.orderId);
      if (order) {
        if (newStatus === INTERNAL_STATUSES.DELIVERED && order.orderStatus !== 'delivered') {
          await transitionOrderStatus({
            orderOrId: order,
            newStatus: 'delivered',
            note: `Delivery confirmed by ${integration.accountName}.`,
            adminUser: userId
          });
        } else if (newStatus === INTERNAL_STATUSES.RETURNED && order.orderStatus !== 'returned') {
          await transitionOrderStatus({
            orderOrId: order,
            newStatus: 'returned',
            note: `Parcel marked returned by ${integration.accountName}.`,
            adminUser: userId
          });
        }
      }
    }

    await CourierEvent.create({
      type: 'status_sync',
      provider: shipment.provider,
      courierIntegrationId: integration._id,
      shipmentId: shipment._id,
      status: 'info',
      message: `Shipment ${shipment.consignmentId} synced: ${oldStatus} -> ${newStatus}`,
      performedBy: userId,
      ipAddress: userIp
    });

    return {
      success: true,
      shipment,
      statusResult
    };
  }

  /**
   * Fetches genuine dashboard statistics from database collections.
   */
  async getDashboardStats() {
    const totalAccounts = await CourierIntegration.countDocuments();
    const activeAccounts = await CourierIntegration.countDocuments({ isActive: true });

    const totalShipments = await CourierShipment.countDocuments();
    const inTransitShipments = await CourierShipment.countDocuments({
      internalStatus: { $in: [INTERNAL_STATUSES.DISPATCHED, INTERNAL_STATUSES.IN_TRANSIT] }
    });
    const deliveredShipments = await CourierShipment.countDocuments({
      internalStatus: { $in: [INTERNAL_STATUSES.DELIVERED, INTERNAL_STATUSES.PARTIALLY_DELIVERED] }
    });
    const returnedShipments = await CourierShipment.countDocuments({
      internalStatus: INTERNAL_STATUSES.RETURNED
    });

    // Pending dispatch orders: Confirmed or Processing orders not yet dispatched
    const dispatchedOrderIds = await CourierShipment.distinct('orderId', {
      internalStatus: { $nin: ['failed', 'cancelled'] }
    });

    const pendingDispatch = await Order.countDocuments({
      orderStatus: { $in: ['confirmed', 'processing', 'packed'] },
      _id: { $nin: dispatchedOrderIds }
    });

    // COD Receivables: delivered shipments not yet settled
    const unsettledDelivered = await CourierShipment.find({
      internalStatus: INTERNAL_STATUSES.DELIVERED,
      settlementStatus: 'unsettled'
    }).select('codAmount');

    const codReceivables = unsettledDelivered.reduce((sum, s) => sum + (s.codAmount || 0), 0);

    return {
      totalAccounts,
      activeAccounts,
      totalShipments,
      pendingDispatch,
      inTransitShipments,
      deliveredShipments,
      returnedShipments,
      codReceivables
    };
  }

  /**
   * Removes sensitive credentials before sending data to frontend.
   */
  sanitizeIntegration(integration) {
    const obj = integration.toObject ? integration.toObject() : { ...integration };
    delete obj.credentialsEncrypted;
    delete obj.tokensEncrypted;
    return obj;
  }
}

module.exports = new CourierService();
