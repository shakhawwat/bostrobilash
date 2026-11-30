/**
 * Asynchronous Activity / Audit Logger
 * Bostrobilash E-Commerce Platform
 */

const { ActivityLog } = require('../models');

/**
 * Log administrative activity asynchronously
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} [params.userId]
 * @param {string} [params.userName]
 * @param {string} params.module - E.g. 'users', 'roles', 'orders', 'invoices', 'inventory', 'auth'
 * @param {string} params.action - E.g. 'create', 'update', 'delete', 'login', 'price_override', 'stock_adjust'
 * @param {string} [params.entityId]
 * @param {string} [params.entityName]
 * @param {string} [params.description]
 * @param {Object} [params.changes]
 * @param {string} [params.result='success'] - 'success' | 'failure'
 * @param {Object} [params.req] - Express request object to extract IP & user-agent
 */
const logActivity = (params) => {
  setImmediate(async () => {
    try {
      const {
        userId = null,
        userName = 'System',
        module,
        action,
        entityId = null,
        entityName = null,
        description = '',
        changes = null,
        result = 'success',
        req = null
      } = params;

      let ipAddress = null;
      let userAgent = null;

      if (req) {
        ipAddress = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || null;
        if (ipAddress && ipAddress.includes(',')) {
          ipAddress = ipAddress.split(',')[0].trim();
        }
        userAgent = req.headers?.['user-agent'] || null;
      }

      await ActivityLog.create({
        userId,
        userName,
        module,
        action,
        entityId: entityId ? String(entityId) : null,
        entityName: entityName ? String(entityName) : null,
        description,
        changes,
        result,
        ipAddress,
        userAgent
      });
    } catch (err) {
      console.error('[ActivityLogger] Error creating log entry:', err.message);
    }
  });
};

module.exports = {
  logActivity
};
