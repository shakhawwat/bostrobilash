const mongoose = require('mongoose');
const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const ProductVariant = require('../models/ProductVariant');
const DeliveryZone = require('../models/DeliveryZone');

const normalizeBanglaNum = (str) => {
  if (!str) return '';
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.toString().replace(/[০-৯]/g, (w) => banglaDigits.indexOf(w));
};

const isValidBDPhone = (phone) => {
  const normalized = normalizeBanglaNum(phone).replace(/[\s-]/g, '');
  return /^(?:\+?88)?01[3-9]\d{8}$/.test(normalized);
};

const cleanBDPhone = (phone) => {
  let normalized = normalizeBanglaNum(phone).replace(/[\s-]/g, '');
  if (normalized.startsWith('+88')) normalized = normalized.slice(3);
  else if (normalized.startsWith('88')) normalized = normalized.slice(2);
  return normalized;
};

// Check if active MongoDB connection is replica set
const isReplicaSet = () => {
  try {
    const topology = mongoose.connection.client?.topology?.description?.type;
    return topology ? topology.includes('ReplicaSet') : false;
  } catch {
    return false;
  }
};

// Generate Order Number: BB-YYMMDD-XXXX
const generateOrderNumber = async (session = null) => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const datePrefix = `BB-${year}${month}${day}`;

  const query = { orderNumber: new RegExp(`^${datePrefix}`) };
  const countToday = session
    ? await Order.countDocuments(query).session(session)
    : await Order.countDocuments(query);

  const seq = (countToday + 1).toString().padStart(4, '0');
  return `${datePrefix}-${seq}`;
};

// Generate Unique Permanent Memo Number: BB-M-YYMMDD-XXXX
const generateMemoNumber = async (session = null) => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const datePrefix = `BB-M-${year}${month}${day}`;

  const query = { memoNumber: new RegExp(`^${datePrefix}`) };
  const countToday = session
    ? await Order.countDocuments(query).session(session)
    : await Order.countDocuments(query);

  const seq = (countToday + 1).toString().padStart(4, '0');
  return `${datePrefix}-${seq}`;
};

exports.createOrder = async (req, res) => {
  const replicaSupported = isReplicaSet();
  const session = replicaSupported ? await mongoose.startSession() : null;

  if (session) {
    session.startTransaction();
  }

  // Track reserved items for non-replica rollback
  const reservedItemsList = [];

  try {
    const {
      customerName,
      customerPhone,
      alternativePhone,
      deliveryAddress,
      deliveryZoneId,
      customerNote,
      items,
      idempotencyKey
    } = req.body;

    // 1. Permanent COD Payment Enforcement
    if (req.body.paymentMethod && req.body.paymentMethod !== 'cod') {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({
        success: false,
        message: 'শুধুমাত্র ক্যাশ অন ডেলিভারি (COD) প্রযোজ্য। অনলাইন পেমেন্ট বর্তমানে গ্রহণযোগ্য নয়।'
      });
    }

    // 1.1 Idempotency Check
    if (idempotencyKey) {
      const q = Order.findOne({ idempotencyKey });
      const existingOrder = session ? await q.session(session) : await q;
      if (existingOrder) {
        if (session) {
          await session.abortTransaction();
          session.endSession();
        }
        return res.status(200).json({
          success: true,
          message: 'অর্ডারটি ইতিমধ্যে তৈরি হয়েছে।',
          data: existingOrder
        });
      }
    }

    // 2. Customer Validation
    if (!customerName || customerName.trim().length < 2) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'সঠিক নাম লিখুন।' });
    }

    if (!customerPhone || !isValidBDPhone(customerPhone)) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (১১ ডিজিট)।' });
    }

    if (alternativePhone && !isValidBDPhone(alternativePhone)) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'বিকল্প মোবাইল নম্বরটি সঠিক নয়।' });
    }

    if (!deliveryAddress || !deliveryAddress.fullAddress || deliveryAddress.fullAddress.trim().length < 5) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'সম্পূর্ণ ডেলিভারি ঠিকানা প্রদান করুন।' });
    }

    // 3. Delivery Zone Validation
    if (!deliveryZoneId) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'ডেলিভারি এরিয়া নির্বাচন করুন।' });
    }

    const zoneQuery = DeliveryZone.findOne({ _id: deliveryZoneId, isActive: true });
    const zone = session ? await zoneQuery.session(session) : await zoneQuery;
    if (!zone) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'নির্বাচিত ডেলিভারি জোন সক্রিয় নয়।' });
    }

    // 4. Cart Items Validation & Stock Reservation
    if (!Array.isArray(items) || items.length === 0) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: 'ব্যাগে কোনো পণ্য নেই।' });
    }

    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const { productId, variantId, quantity } = item;
      const requestedQty = parseInt(quantity, 10);
      if (!requestedQty || requestedQty < 1) {
        throw new Error('পণ্যের সঠিক পরিমাণ নির্বাচন করুন।');
      }

      // Fetch Product & Variant
      const prodQuery = Product.findOne({ _id: productId, status: 'active' });
      const product = session ? await prodQuery.session(session) : await prodQuery;
      if (!product) {
        throw new Error('নির্বাচিত পণ্য উপলভ্য নেই।');
      }

      let variant;
      if (session) {
        variant = await ProductVariant.findOne({ _id: variantId, productId, isActive: true }).session(session);
        if (!variant) throw new Error('নির্বাচিত পণ্যের ভেরিয়েন্ট উপলভ্য নেই।');
        const availableStock = variant.stock - (variant.reservedStock || 0);
        if (availableStock < requestedQty) {
          throw new Error(`${product.name} পর্যাপ্ত স্টকে নেই। বর্তমান স্টক: ${availableStock}`);
        }
        variant.reservedStock = (variant.reservedStock || 0) + requestedQty;
        await variant.save({ session });
      } else {
        // Atomic conditional reservation on standalone MongoDB:
        // Update ONLY if (stock - reservedStock) >= requestedQty
        const updatedVariant = await ProductVariant.findOneAndUpdate(
          {
            _id: variantId,
            productId,
            isActive: true,
            $expr: {
              $gte: [
                { $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] },
                requestedQty
              ]
            }
          },
          {
            $inc: { reservedStock: requestedQty }
          },
          { new: true }
        );

        if (!updatedVariant) {
          throw new Error(`${product.name} পর্যাপ্ত স্টকে নেই বা ভেরিয়েন্টটি সক্রিয় নেই।`);
        }
        variant = updatedVariant;
        reservedItemsList.push({ variantId, quantity: requestedQty });
      }

      const unitPrice = variant.priceOverride || product.salePrice || product.regularPrice;
      const totalPrice = unitPrice * requestedQty;
      subtotal += totalPrice;

      orderItems.push({
        productId: product._id,
        variantId: variant._id,
        title: product.name,
        slug: product.slug,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        image: (product.images && product.images.length > 0)
          ? (typeof product.images[0] === 'string' ? product.images[0] : product.images[0].url)
          : (product.image || ''),
        unitPrice,
        quantity: requestedQty,
        totalPrice
      });
    }

    const deliveryCharge = zone.deliveryCharge;
    const discount = 0;
    const totalAmount = subtotal + deliveryCharge - discount;

    const orderNumber = await generateOrderNumber(session);
    const memoNumber = await generateMemoNumber(session);
    const accessToken = crypto.randomBytes(24).toString('hex');

    const newOrder = new Order({
      orderNumber,
      memoNumber,
      accessToken,
      customerName: customerName.trim(),
      customerPhone: cleanBDPhone(customerPhone),
      alternativePhone: alternativePhone ? cleanBDPhone(alternativePhone) : '',
      deliveryAddress: {
        division: deliveryAddress.division || '',
        district: deliveryAddress.district || '',
        thana: deliveryAddress.thana || '',
        fullAddress: deliveryAddress.fullAddress.trim()
      },
      deliveryZone: {
        id: zone._id,
        name: zone.name,
        code: zone.code,
        charge: zone.deliveryCharge
      },
      customerNote: (customerNote || '').trim(),
      items: orderItems,
      subtotal,
      deliveryCharge,
      discount,
      totalAmount,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'pending',
      statusHistory: [
        {
          status: 'pending',
          note: 'অর্ডার সফলভাবে গ্রহণ করা হয়েছে (ক্যাশ অন ডেলিভারি)'
        }
      ],
      idempotencyKey: idempotencyKey || null
    });

    if (session) {
      await newOrder.save({ session });
      await session.commitTransaction();
      session.endSession();
    } else {
      await newOrder.save();
    }

    // Trigger Conversions API in background (non-blocking)
    try {
      const { MetaTrackingSettings } = require('../models');
      const { sendCapiEvent } = require('../services/metaTrackingService');
      MetaTrackingSettings.findOne({ isSingleton: true }).then((settings) => {
        if (settings && settings.capiEnabled) {
          const isPurchase = settings.purchaseStrategy === 'order_created';
          const eventName = isPurchase ? 'Purchase' : 'OrderPlaced';
          const eventId = `order_${newOrder.orderNumber}_${eventName.toLowerCase()}`;
          const amountBdt = (newOrder.totalAmount || 0) / 100;
          sendCapiEvent({
            eventName,
            eventId,
            eventSourceUrl: `https://${settings.domain || 'bostrobilash.online'}/order-success`,
            userData: {
              email: newOrder.customerEmail || '',
              phone: newOrder.customerPhone || '',
              clientIpAddress: req.ip || req.headers['x-forwarded-for'],
              clientUserAgent: req.headers['user-agent']
            },
            customData: {
              currency: 'BDT',
              value: amountBdt,
              contentIds: (newOrder.items || []).map(i => String(i.sku || i.productId)),
              contents: (newOrder.items || []).map(i => ({
                id: String(i.sku || i.productId),
                quantity: i.quantity,
                item_price: (i.unitPrice || 0) / 100
              })),
              numItems: (newOrder.items || []).reduce((acc, i) => acc + (i.quantity || 1), 0),
              orderId: newOrder.orderNumber
            },
            orderNumber: newOrder.orderNumber
          }).catch(err => console.error('CAPI order trigger error:', err.message));
        }
      }).catch(err => console.error('CAPI settings lookup error:', err.message));
    } catch (e) {
      // non-fatal
    }

    res.status(201).json({
      success: true,
      message: 'আপনার অর্ডারটি সফলভাবে সম্পন্ন হয়েছে!',
      data: newOrder
    });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    } else if (reservedItemsList.length > 0) {
      // Compensating rollback for standalone mode
      for (const resItem of reservedItemsList) {
        try {
          await ProductVariant.updateOne(
            { _id: resItem.variantId },
            { $inc: { reservedStock: -resItem.quantity } }
          );
        } catch (e) {
          console.error('Rollback error for variant:', resItem.variantId, e);
        }
      }
    }

    console.error('Order creation error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message || 'অর্ডার সম্পন্ন করতে সমস্যা হয়েছে।'
    });
  }
};

exports.getOrderByOrderNumber = async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const { token, phone } = req.query;

    if (!orderNumber) {
      return res.status(400).json({ success: false, message: 'অর্ডার নম্বর প্রয়োজন।' });
    }

    const query = { orderNumber: orderNumber.toUpperCase().trim() };
    if (token) {
      query.accessToken = token.trim();
    } else if (phone) {
      query.customerPhone = cleanBDPhone(phone);
    } else {
      return res.status(401).json({
        success: false,
        message: 'অননুমোদিত অনুরোধ। সঠিক অ্যাক্সেস টোকেন বা মোবাইল নম্বর প্রদান করুন।'
      });
    }

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({ success: false, message: 'অর্ডারটি খুঁজে পাওয়া যায়নি।' });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'অর্ডারের তথ্য আনতে সমস্যা হয়েছে।'
    });
  }
};

/**
 * Public Order Tracking API
 * POST /api/v1/orders/track
 * Requires orderNumber and phone
 */
exports.trackOrder = async (req, res) => {
  try {
    const { orderNumber, phone } = req.body;

    if (!orderNumber || !phone) {
      return res.status(400).json({
        success: false,
        message: 'অর্ডার নম্বর ও মোবাইল নম্বর উভয়ই প্রদান করা আবশ্যক।'
      });
    }

    const normalizedOrderNo = String(orderNumber).toUpperCase().trim();
    const normalizedPhone = cleanBDPhone(phone);

    const order = await Order.findOne({
      orderNumber: normalizedOrderNo,
      customerPhone: normalizedPhone
    }).lean();

    // Generic error to prevent enumeration
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'প্রদত্ত তথ্য অনুযায়ী কোনো অর্ডার পাওয়া যায়নি। সঠিক অর্ডার নম্বর ও মোবাইল নম্বর দিন।'
      });
    }

    // Mask phone number: e.g. 017****5678
    const maskedPhone = order.customerPhone.length >= 8
      ? order.customerPhone.slice(0, 3) + '****' + order.customerPhone.slice(-4)
      : order.customerPhone;

    // Filter customer-facing status history (strip internal/admin details)
    const publicStatusHistory = (order.statusHistory || []).map((h) => ({
      status: h.status,
      changedAt: h.changedAt
    }));

    return res.json({
      success: true,
      data: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        customerName: order.customerName,
        customerPhoneMasked: maskedPhone,
        deliveryZoneName: order.deliveryZone?.name || '',
        subtotal: order.subtotal,
        deliveryCharge: order.deliveryCharge,
        discount: order.discount,
        totalAmount: order.totalAmount,
        items: (order.items || []).map((item) => ({
          title: item.title,
          sku: item.sku,
          size: item.size,
          color: item.color,
          image: item.image,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice
        })),
        statusHistory: publicStatusHistory
      }
    });
  } catch (error) {
    console.error('trackOrder error:', error);
    return res.status(500).json({
      success: false,
      message: 'ট্র্যাকিং তথ্য লোড করতে সমস্যা হয়েছে।'
    });
  }
};
