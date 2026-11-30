const mongoose = require('mongoose');
const Order = require('../models/Order');
const ProductVariant = require('../models/ProductVariant');
const InventoryMovement = require('../models/InventoryMovement');
const Settings = require('../models/Settings');
const { generateOrderMemoHtml } = require('../utils/memoGenerator');
const { transitionOrderStatus } = require('../services/orderStateService');

// Controlled status transitions
const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  cancelled: [],
  returned: []
};

// Check if replica set is active
const isReplicaSet = () => {
  try {
    const topology = mongoose.connection.client?.topology?.description?.type;
    return topology ? topology.includes('ReplicaSet') : false;
  } catch {
    return false;
  }
};

// Helper: Sanitize string for CSV to prevent formula injection (=, +, -, @)
const sanitizeCsvField = (val) => {
  if (val === null || val === undefined) return '';
  let str = String(val).replace(/"/g, '""');
  if (/^[=\+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return `"${str}"`;
};

/**
 * GET /api/v1/admin/orders
 * List orders with search, filters, and pagination
 */
exports.getOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      orderStatus,
      paymentStatus,
      startDate,
      endDate
    } = req.query;

    const query = {};

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { orderNumber: { $regex: s, $options: 'i' } },
        { customerName: { $regex: s, $options: 'i' } },
        { customerPhone: { $regex: s, $options: 'i' } }
      ];
    }

    if (orderStatus && orderStatus !== 'all') {
      query.orderStatus = orderStatus;
    }

    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = paymentStatus;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(query)
    ]);

    return res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    console.error('getOrders error:', error);
    return res.status(500).json({ success: false, message: 'অর্ডার তালিকা লোড করতে সমস্যা হয়েছে।' });
  }
};

/**
 * GET /api/v1/admin/orders/:id
 * Get single order details with historical snapshot
 */
exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'অকার্যকর অর্ডার আইডি।' });
    }

    const order = await Order.findById(id).lean();
    if (!order) {
      return res.status(404).json({ success: false, message: 'অর্ডার পাওয়া যায়নি।' });
    }

    return res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('getOrderById error:', error);
    return res.status(500).json({ success: false, message: 'অর্ডারের বিবরণ লোড করতে সমস্যা হয়েছে।' });
  }
};

/**
 * PATCH /api/v1/admin/orders/:id/status
 * Controlled status transition with inventory synchronization
 */
exports.updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status: newStatus, note = '', restockReturned = false } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'অকার্যকর অর্ডার আইডি।' });
  }

  try {
    const adminUser = req.session?.adminId || null;
    const updatedOrder = await transitionOrderStatus({
      orderOrId: id,
      newStatus,
      note,
      adminUser,
      restockReturned
    });

    // Trigger Conversions API Purchase event upon delivery if configured with 'delivery_confirmed' strategy
    if (newStatus === 'delivered') {
      try {
        const { MetaTrackingSettings } = require('../models');
        const { sendCapiEvent } = require('../services/metaTrackingService');
        MetaTrackingSettings.findOne({ isSingleton: true }).then((settings) => {
          if (settings && settings.capiEnabled && settings.purchaseStrategy === 'delivery_confirmed') {
            const eventId = `order_${updatedOrder.orderNumber}_purchase_delivered`;
            const amountBdt = (updatedOrder.totalAmount || 0) / 100;
            sendCapiEvent({
              eventName: 'Purchase',
              eventId,
              eventSourceUrl: `https://${settings.domain || 'bostrobilash.online'}`,
              userData: {
                email: updatedOrder.customerEmail || '',
                phone: updatedOrder.customerPhone || ''
              },
              customData: {
                currency: 'BDT',
                value: amountBdt,
                contentIds: (updatedOrder.items || []).map(i => String(i.sku || i.productId)),
                contents: (updatedOrder.items || []).map(i => ({
                  id: String(i.sku || i.productId),
                  quantity: i.quantity,
                  item_price: (i.unitPrice || 0) / 100
                })),
                numItems: (updatedOrder.items || []).reduce((acc, i) => acc + (i.quantity || 1), 0),
                orderId: updatedOrder.orderNumber
              },
              orderNumber: updatedOrder.orderNumber
            }).catch(err => console.error('CAPI delivery trigger error:', err.message));
          }
        }).catch(err => console.error('CAPI lookup error:', err.message));
      } catch (e) {
        // non-fatal
      }
    }

    return res.json({
      success: true,
      message: 'অর্ডারের অবস্থা সফলভাবে আপডেট করা হয়েছে।',
      data: updatedOrder
    });
  } catch (error) {
    console.error('updateOrderStatus error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।'
    });
  }
};

/**
 * POST /api/v1/admin/orders/:id/cancel
 * Cancel order shortcut with reason and inventory release
 */
exports.cancelOrder = async (req, res) => {
  req.body.status = 'cancelled';
  return exports.updateOrderStatus(req, res);
};

/**
 * PATCH /api/v1/admin/orders/:id/courier
 * Update manual courier details
 */
exports.updateCourierDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { provider, consignmentId, trackingNumber, trackingUrl, shippingCost, deliveryStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'অকার্যকর অর্ডার আইডি।' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'অর্ডার পাওয়া যায়নি।' });
    }

    order.courier = {
      provider: provider !== undefined ? provider.trim() : order.courier?.provider || '',
      consignmentId: consignmentId !== undefined ? consignmentId.trim() : order.courier?.consignmentId || '',
      trackingNumber: trackingNumber !== undefined ? trackingNumber.trim() : order.courier?.trackingNumber || '',
      trackingUrl: trackingUrl !== undefined ? trackingUrl.trim() : order.courier?.trackingUrl || '',
      shippingCost: shippingCost !== undefined ? Math.max(0, Math.round(Number(shippingCost))) : order.courier?.shippingCost || 0,
      deliveryStatus: deliveryStatus !== undefined ? deliveryStatus.trim() : order.courier?.deliveryStatus || ''
    };

    if (consignmentId) {
      order.adminNotes.push({
        note: `কুরিয়ার তথ্য আপডেট: ${provider || 'কুরিয়ার'} - কনসাইনমেন্ট #${consignmentId}`,
        author: 'Admin'
      });
    }

    await order.save();
    return res.json({
      success: true,
      message: 'কুরিয়ার তথ্য সফলভাবে সংরক্ষণ করা হয়েছে।',
      data: order
    });
  } catch (error) {
    console.error('updateCourierDetails error:', error);
    return res.status(500).json({ success: false, message: 'কুরিয়ার তথ্য আপডেট করতে সমস্যা হয়েছে।' });
  }
};

/**
 * PATCH /api/v1/admin/orders/:id/payment
 * Update payment status (unpaid, paid, partially_paid, refunded)
 */
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, note = '' } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'অকার্যকর অর্ডার আইডি।' });
    }

    const allowed = ['unpaid', 'paid', 'partially_paid', 'refunded'];
    if (!allowed.includes(paymentStatus)) {
      return res.status(400).json({ success: false, message: 'অকার্যকর পেমেন্ট স্ট্যাটাস।' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'অর্ডার পাওয়া যায়নি।' });
    }

    order.paymentStatus = paymentStatus;
    if (note) {
      order.adminNotes.push({
        note: `পেমেন্ট স্ট্যাটাস পরিবর্তন: ${paymentStatus}. নোট: ${note}`,
        author: 'Admin'
      });
    }

    await order.save();
    return res.json({
      success: true,
      message: 'পেমেন্ট স্ট্যাটাস সফলভাবে আপডেট করা হয়েছে।',
      data: order
    });
  } catch (error) {
    console.error('updatePaymentStatus error:', error);
    return res.status(500).json({ success: false, message: 'পেমেন্ট স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।' });
  }
};

/**
 * PATCH /api/v1/admin/orders/:id/notes
 * Add internal admin note (private)
 */
exports.addAdminNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'অকার্যকর অর্ডার আইডি।' });
    }

    if (!note || !note.trim()) {
      return res.status(400).json({ success: false, message: 'নোট লিখুন।' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'অর্ডার পাওয়া যায়নি।' });
    }

    order.adminNotes.push({
      note: note.trim(),
      author: 'Admin',
      createdAt: new Date()
    });

    await order.save();
    return res.json({
      success: true,
      message: 'অভ্যন্তরীণ নোট সফলভাবে সংরক্ষিত হয়েছে।',
      data: order.adminNotes
    });
  } catch (error) {
    console.error('addAdminNote error:', error);
    return res.status(500).json({ success: false, message: 'নোট সংরক্ষণ করতে সমস্যা হয়েছে।' });
  }
};

/**
 * GET /api/v1/admin/orders/export
 * Export order records as CSV with formula injection prevention
 */
exports.exportOrdersCsv = async (req, res) => {
  try {
    const { search = '', orderStatus, paymentStatus, startDate, endDate } = req.query;

    const query = {};
    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { orderNumber: { $regex: s, $options: 'i' } },
        { customerName: { $regex: s, $options: 'i' } },
        { customerPhone: { $regex: s, $options: 'i' } }
      ];
    }
    if (orderStatus && orderStatus !== 'all') query.orderStatus = orderStatus;
    if (paymentStatus && paymentStatus !== 'all') query.paymentStatus = paymentStatus;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    // Limit exports to maximum 1000 records
    const orders = await Order.find(query).sort({ createdAt: -1 }).limit(1000).lean();

    const headers = [
      'Order Number',
      'Date',
      'Customer Name',
      'Customer Phone',
      'Delivery Address',
      'Delivery Zone',
      'Items Count',
      'Subtotal (BDT)',
      'Delivery Charge (BDT)',
      'Total Amount (BDT)',
      'Payment Method',
      'Payment Status',
      'Order Status'
    ];

    const rows = orders.map((o) => [
      sanitizeCsvField(o.orderNumber),
      sanitizeCsvField(new Date(o.createdAt).toISOString().split('T')[0]),
      sanitizeCsvField(o.customerName),
      sanitizeCsvField(o.customerPhone),
      sanitizeCsvField(o.deliveryAddress?.fullAddress || ''),
      sanitizeCsvField(o.deliveryZone?.name || ''),
      sanitizeCsvField(o.items?.reduce((acc, i) => acc + i.quantity, 0) || 0),
      sanitizeCsvField((o.subtotal / 100).toFixed(2)),
      sanitizeCsvField((o.deliveryCharge / 100).toFixed(2)),
      sanitizeCsvField((o.totalAmount / 100).toFixed(2)),
      sanitizeCsvField(o.paymentMethod),
      sanitizeCsvField(o.paymentStatus),
      sanitizeCsvField(o.orderStatus)
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bostrobilash_orders_${Date.now()}.csv"`);
    return res.status(200).send('\uFEFF' + csvContent); // UTF-8 BOM for Excel
  } catch (error) {
    console.error('exportOrdersCsv error:', error);
    return res.status(500).json({ success: false, message: 'সিএসভি এক্সপোর্ট করতে সমস্যা হয়েছে।' });
  }
};

/**
 * GET /api/v1/admin/orders/:id/invoice (Order Memo for Admin)
 */
exports.getOrderInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('অকার্যকর অর্ডার আইডি');
    }

    const order = await Order.findById(id).lean();
    if (!order) {
      return res.status(404).send('অর্ডার পাওয়া যায়নি');
    }

    const html = await generateOrderMemoHtml(order);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return res.status(200).send(html);
  } catch (error) {
    console.error('getOrderInvoice error:', error);
    return res.status(500).send('ইনভয়েস/মেমো তৈরি করতে সমস্যা হয়েছে।');
  }
};
