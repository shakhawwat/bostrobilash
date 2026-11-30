/**
 * Bostrobilash (বস্ত্রবিলাস) — Central Order State Service
 * Enforces business rules, inventory consistency, and audit history during order status transitions.
 */

const mongoose = require('mongoose');
const { Order, ProductVariant, InventoryMovement } = require('../models');

// Controlled status transitions mapping
const ALLOWED_ORDER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'partially_delivered', 'returned'],
  delivered: ['returned'],
  partially_delivered: ['delivered', 'returned'],
  cancelled: [],
  returned: []
};

/**
 * Transitions an order to a new status safely with full inventory consistency.
 * @param {object} params
 * @param {string|Order} params.orderOrId - Order document or Order ObjectId
 * @param {string} params.newStatus - Target status
 * @param {string} params.note - Transition note / audit explanation
 * @param {string|ObjectId} params.adminUser - Admin user performing transition
 * @param {boolean} params.restockReturned - Whether to restock upon return
 * @param {object} params.courierInfo - Optional courier consignment updates
 * @param {ClientSession} params.session - Optional MongoDB session
 * @returns {Promise<Order>}
 */
async function transitionOrderStatus({
  orderOrId,
  newStatus,
  note = '',
  adminUser = null,
  restockReturned = false,
  courierInfo = null,
  session = null
}) {
  let order = null;
  if (typeof orderOrId === 'object' && orderOrId._id) {
    order = orderOrId;
  } else {
    order = await Order.findById(orderOrId).session(session || null);
  }

  if (!order) {
    throw new Error('Order not found.');
  }

  const currentStatus = order.orderStatus;

  // Idempotency: if already at target status, update courier info if provided and return
  if (currentStatus === newStatus) {
    if (courierInfo) {
      order.courier = { ...(order.courier?.toObject ? order.courier.toObject() : order.courier), ...courierInfo };
      await order.save(session ? { session } : {});
    }
    return order;
  }

  const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(newStatus)) {
    throw new Error(`Order status transition from '${currentStatus}' to '${newStatus}' is not permitted.`);
  }

  // 1. Cancelled: release reserved inventory
  if (newStatus === 'cancelled') {
    for (const item of order.items || []) {
      if (item.variantId) {
        if (session) {
          const v = await ProductVariant.findById(item.variantId).session(session);
          if (v) {
            v.reservedStock = Math.max(0, (v.reservedStock || 0) - item.quantity);
            await v.save({ session });
          }
        } else {
          await ProductVariant.updateOne(
            { _id: item.variantId },
            { $inc: { reservedStock: -item.quantity } }
          );
        }

        await InventoryMovement.create(
          [
            {
              variantId: item.variantId,
              type: 'release',
              quantity: item.quantity,
              referenceType: 'Order',
              referenceId: order._id,
              note: `Order cancellation reserved stock released (Order #${order.orderNumber})`
            }
          ],
          session ? { session } : {}
        );
      }
    }
  }

  // 2. Delivered / Partially Delivered: deduct permanent stock only once
  if (['delivered', 'partially_delivered'].includes(newStatus) && !order.stockDeducted) {
    for (const item of order.items || []) {
      if (item.variantId) {
        const v = await ProductVariant.findById(item.variantId).session(session || null);
        if (v) {
          const prevStock = v.stock || 0;
          const newStock = Math.max(0, prevStock - item.quantity);
          v.stock = newStock;
          v.reservedStock = Math.max(0, (v.reservedStock || 0) - item.quantity);
          await v.save(session ? { session } : {});

          try {
            await InventoryMovement.create(
              [
                {
                  productId: v.productId || item.productId || new mongoose.Types.ObjectId(),
                  variantId: v._id,
                  previousQuantity: prevStock,
                  adjustmentQuantity: -item.quantity,
                  resultingQuantity: newStock,
                  reason: `Order delivery completed: permanent stock deduction (Order #${order.orderNumber})`,
                  adminId: adminUser
                }
              ],
              session ? { session } : {}
            );
          } catch (e) {
            // Non-fatal if inventory audit log fails
          }
        }
      }
    }
    order.stockDeducted = true;
  }

  // 3. Returned: Restock only if administrator explicitly confirms
  if (newStatus === 'returned' && restockReturned) {
    for (const item of order.items || []) {
      if (item.variantId) {
        const v = await ProductVariant.findById(item.variantId).session(session || null);
        if (v) {
          const prevStock = v.stock || 0;
          const newStock = prevStock + item.quantity;
          v.stock = newStock;
          await v.save(session ? { session } : {});

          try {
            await InventoryMovement.create(
              [
                {
                  productId: v.productId || item.productId || new mongoose.Types.ObjectId(),
                  variantId: v._id,
                  previousQuantity: prevStock,
                  adjustmentQuantity: item.quantity,
                  resultingQuantity: newStock,
                  reason: `Returned goods restocked upon admin confirmation (Order #${order.orderNumber})`,
                  adminId: adminUser
                }
              ],
              session ? { session } : {}
            );
          } catch (e) {
            // Non-fatal
          }
        }
      }
    }
  }

  // Update order status and status history
  order.orderStatus = newStatus;
  if (courierInfo) {
    order.courier = { ...(order.courier?.toObject ? order.courier.toObject() : order.courier), ...courierInfo };
  }

  order.statusHistory.push({
    status: newStatus,
    note: note || `Status updated from ${currentStatus} to ${newStatus}`,
    changedAt: new Date(),
    changedBy: adminUser
  });

  await order.save(session ? { session } : {});
  return order;
}

module.exports = {
  ALLOWED_ORDER_TRANSITIONS,
  transitionOrderStatus
};
