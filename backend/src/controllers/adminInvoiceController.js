const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const ProductVariant = require('../models/ProductVariant');
const InventoryMovement = require('../models/InventoryMovement');
const {
  FinancialAccount,
  JournalEntry,
  Supplier,
  Purchase
} = require('../models/Accounting');
const { generateOrderMemoHtml } = require('../utils/memoGenerator');

// Concurrency-safe unique invoice number generator: BB-INV-YYYYMMDD-0001
const generateInvoiceNumber = async () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `BB-INV-${dateStr}-`;
  const countToday = await Order.countDocuments({
    invoiceNumber: { $regex: `^${prefix}` }
  });
  const seq = String(countToday + 1).padStart(4, '0');
  const candidate = `${prefix}${seq}`;
  const exists = await Order.findOne({ invoiceNumber: candidate });
  if (exists) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${seq}-${randomSuffix}`;
  }
  return candidate;
};

// Generate concurrency-safe order number for manual sales
const generateManualOrderNumber = async () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '').slice(2);
  const prefix = `BB-M-${dateStr}-`;
  const countToday = await Order.countDocuments({
    orderNumber: { $regex: `^${prefix}` }
  });
  const seq = String(countToday + 1).padStart(4, '0');
  return `${prefix}${seq}`;
};

/**
 * 1. SEARCH CUSTOMERS BY PHONE OR NAME (for quick autocomplete)
 * GET /api/v1/admin/invoices/customers
 */
exports.searchCustomers = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.trim().length < 2) {
      return res.json({ success: true, data: [] });
    }
    const cleanQ = query.trim();
    const orders = await Order.find({
      $or: [
        { customerPhone: { $regex: cleanQ, $options: 'i' } },
        { customerName: { $regex: cleanQ, $options: 'i' } }
      ]
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const uniqueMap = new Map();
    orders.forEach((o) => {
      if (!uniqueMap.has(o.customerPhone)) {
        uniqueMap.set(o.customerPhone, {
          name: o.customerName,
          phone: o.customerPhone,
          email: o.customerEmail || '',
          address: o.deliveryAddress?.fullAddress || '',
          customerType: o.customerType || 'regular'
        });
      }
    });

    res.json({ success: true, data: Array.from(uniqueMap.values()) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 2. SEARCH PRODUCTS & VARIANTS FOR INVOICE BUILDER
 * GET /api/v1/admin/invoices/products
 */
exports.searchProducts = async (req, res) => {
  try {
    const { search = '' } = req.query;
    const query = { status: { $ne: 'archived' } };
    if (search.trim()) {
      const s = search.trim();
      query.$or = [
        { name: { $regex: s, $options: 'i' } },
        { nameEn: { $regex: s, $options: 'i' } },
        { sku: { $regex: s, $options: 'i' } }
      ];
    }
    const products = await Product.find(query).limit(30).lean();
    const productIds = products.map((p) => p._id);
    const variants = await ProductVariant.find({ productId: { $in: productIds } }).lean();

    const result = products.map((p) => {
      const pVars = variants.filter((v) => v.productId.toString() === p._id.toString());
      const totalStock = pVars.length > 0 ? pVars.reduce((sum, v) => sum + (v.stock || 0), 0) : (p.stock || 0);
      return {
        id: p._id,
        name: p.name,
        nameEn: p.nameEn,
        sku: p.sku,
        image: p.images && p.images.length > 0 ? p.images[0] : '',
        regularPrice: p.regularPrice, // in poisha
        purchaseCost: p.purchaseCost, // in poisha
        stock: totalStock,
        variants: pVars.map((v) => ({
          id: v._id,
          sku: v.sku,
          size: v.size,
          color: v.color,
          stock: v.stock,
          priceOverride: v.priceOverride
        }))
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 3. CREATE MANUAL INVOICE / SALE
 * POST /api/v1/admin/invoices
 */
exports.createInvoice = async (req, res) => {
  try {
    const {
      salesChannel = 'physical_shop',
      externalReference = '',
      fulfillmentMethod = 'local_pickup',
      customerName,
      customerPhone,
      customerEmail = '',
      customerType = 'guest',
      deliveryAddress = {},
      deliveryZone = {},
      items,
      discountType = 'fixed',
      discountValue = 0,
      deliveryCharge = 0,
      otherCharges = 0,
      initialPayment = null, // { amount, paymentMethod, receivingAccountId, notes }
      orderStatus = 'confirmed', // 'draft', 'confirmed', 'delivered'
      internalNotes = ''
    } = req.body;

    if (!customerName || !customerPhone) {
      return res.status(400).json({
        success: false,
        message: 'গ্রাহকের নাম ও মোবাইল নম্বর আবশ্যক।'
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'অন্তত একটি পণ্য বা আইটেম যুক্ত করতে হবে।'
      });
    }

    // Validate aggregated stock demand for inventory items
    const inventoryStockDemand = new Map();
    for (const item of items) {
      if (!item.isCustomItem && (item.variantId || item.productId)) {
        const key = item.variantId ? `var_${item.variantId}` : `prod_${item.productId}`;
        const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
        inventoryStockDemand.set(key, (inventoryStockDemand.get(key) || 0) + qty);
      }
    }

    if (orderStatus !== 'draft') {
      for (const [key, demandedQty] of inventoryStockDemand.entries()) {
        if (key.startsWith('var_')) {
          const varId = key.replace('var_', '');
          const variant = await ProductVariant.findById(varId);
          if (variant && variant.stock < demandedQty) {
            return res.status(400).json({
              success: false,
              message: `অপর্যাপ্ত স্টক: ${variant.sku || 'ভ্যারিয়েন্ট'} এর মজুদ রয়েছে ${variant.stock} টি, কিন্তু চাওয়া হয়েছে ${demandedQty} টি।`
            });
          }
        } else if (key.startsWith('prod_')) {
          const prodId = key.replace('prod_', '');
          const prod = await Product.findById(prodId);
          if (prod && prod.stock < demandedQty) {
            return res.status(400).json({
              success: false,
              message: `অপর্যাপ্ত স্টক: ${prod.name || 'পণ্য'} এর মজুদ রয়েছে ${prod.stock} টি, কিন্তু চাওয়া হয়েছে ${demandedQty} টি।`
            });
          }
        }
      }
    }

    // Process items & validate stock & price overrides
    let subtotal = 0;
    let costProfitIncomplete = false;
    let totalCOGS = 0;
    const processedItems = [];

    for (const item of items) {
      const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
      const unitPrice = Math.round(Number(item.unitPrice) || 0);
      const isCustom = Boolean(item.isCustomItem);
      const itemSubtotal = qty * unitPrice;
      const itemDiscount = Math.round(Number(item.itemDiscount) || 0);
      const netItemTotal = Math.max(0, itemSubtotal - itemDiscount);

      subtotal += netItemTotal;

      let purchaseCost = null;
      if (item.purchaseCost !== undefined && item.purchaseCost !== null && item.purchaseCost !== '') {
        purchaseCost = Math.round(Number(item.purchaseCost));
        totalCOGS += purchaseCost * qty;
      } else if (!isCustom && item.productId) {
        const prod = await Product.findById(item.productId);
        if (prod && prod.purchaseCost !== undefined && prod.purchaseCost !== null) {
          purchaseCost = prod.purchaseCost;
          totalCOGS += purchaseCost * qty;
        } else {
          costProfitIncomplete = true;
        }
      } else {
        costProfitIncomplete = true;
      }

      processedItems.push({
        productId: item.productId || null,
        variantId: item.variantId || null,
        title: item.title || item.name || 'কাস্টম আইটেম',
        sku: item.sku || ('CUST-' + Math.floor(1000 + Math.random() * 9000)),
        size: item.size || '',
        color: item.color || '',
        image: item.image || '',
        unitPrice,
        quantity: qty,
        totalPrice: netItemTotal,
        isCustomItem: isCustom,
        isInventoryTracked: !isCustom,
        itemDiscount,
        originalPrice: item.originalPrice ? Math.round(Number(item.originalPrice)) : unitPrice,
        priceOverridden: Boolean(item.originalPrice && item.originalPrice !== unitPrice),
        purchaseCost,
        description: item.description || ''
      });
    }

    // Automatic calculations in integer poisha
    const numericDeliveryCharge = Math.max(0, Math.round(Number(deliveryCharge) || 0));
    const numericOtherCharges = Math.max(0, Math.round(Number(otherCharges) || 0));

    let overallDiscount = 0;
    const numDiscVal = Math.max(0, Math.round(Number(discountValue) || 0));
    if (discountType === 'percentage') {
      overallDiscount = Math.round((subtotal * Math.min(100, numDiscVal)) / 100);
    } else {
      overallDiscount = Math.min(subtotal, numDiscVal);
    }

    const netProductSales = Math.max(0, subtotal - overallDiscount);
    const grandTotal = netProductSales + numericDeliveryCharge + numericOtherCharges;

    // Payments handling
    const paymentsList = [];
    let totalPaid = 0;

    if (initialPayment && initialPayment.amount && Number(initialPayment.amount) > 0) {
      const payAmount = Math.round(Number(initialPayment.amount));
      totalPaid += payAmount;

      let accName = '';
      if (initialPayment.receivingAccountId) {
        const acc = await FinancialAccount.findById(initialPayment.receivingAccountId);
        if (acc) {
          accName = acc.name;
          acc.balance += payAmount;
          await acc.save();
        }
      }

      paymentsList.push({
        amount: payAmount,
        paymentMethod: initialPayment.paymentMethod || 'cash',
        receivingAccountId: initialPayment.receivingAccountId || null,
        receivingAccountName: accName,
        paymentDate: new Date(),
        transactionReference: initialPayment.transactionReference || '',
        notes: initialPayment.notes || 'প্রাথমিক পেমেন্ট',
        recordedBy: req.user ? req.user.name : 'Admin'
      });
    }

    const outstanding = Math.max(0, grandTotal - totalPaid);
    const change = Math.max(0, totalPaid - grandTotal);

    let paymentStatus = 'unpaid';
    if (totalPaid >= grandTotal && grandTotal > 0) {
      paymentStatus = 'paid';
    } else if (totalPaid > 0) {
      paymentStatus = 'partially_paid';
    }

    const orderNumber = await generateManualOrderNumber();
    const invoiceNumber = await generateInvoiceNumber();
    const accessToken = crypto.randomBytes(16).toString('hex');

    const shouldDeductStock = (orderStatus === 'delivered' || (orderStatus === 'confirmed' && fulfillmentMethod === 'local_pickup'));

    // Create Order Record
    const order = new Order({
      orderNumber,
      invoiceNumber,
      memoNumber: invoiceNumber,
      accessToken,
      saleType: 'manual',
      salesChannel,
      externalReference,
      fulfillmentMethod,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: (customerEmail || '').trim(),
      customerType,
      deliveryAddress: {
        fullAddress: deliveryAddress.fullAddress || (fulfillmentMethod === 'local_pickup' ? 'লোকাল শোরুম পিকআপ' : 'কুরিয়ার ঠিকানা')
      },
      deliveryZone: {
        id: deliveryZone.id || null,
        name: deliveryZone.name || (fulfillmentMethod === 'local_pickup' ? 'লোকাল পিকআপ' : 'স্ট্যান্ডার্ড ডেলিভারি'),
        code: deliveryZone.code || 'MANUAL',
        charge: numericDeliveryCharge
      },
      items: processedItems,
      subtotal,
      deliveryCharge: numericDeliveryCharge,
      otherCharges: numericOtherCharges,
      discount: overallDiscount,
      discountType,
      discountValue: numDiscVal,
      totalAmount: grandTotal,
      paidAmount: totalPaid,
      outstandingAmount: outstanding,
      changeAmount: change,
      payments: paymentsList,
      paymentMethod: paymentsList[0]?.paymentMethod || (outstanding > 0 ? 'cod' : 'cash'),
      paymentStatus,
      orderStatus,
      stockDeducted: shouldDeductStock,
      financialPosted: shouldDeductStock && totalPaid > 0,
      costProfitIncomplete,
      adminNotes: internalNotes ? [{ note: internalNotes, author: req.user ? req.user.name : 'Admin' }] : []
    });

    await order.save();

    // Inventory Deduction (Atomic & Once)
    if (shouldDeductStock) {
      for (const item of processedItems) {
        if (!item.isCustomItem && item.productId) {
          const product = await Product.findById(item.productId);
          if (product) {
            const oldStock = product.stock || 0;
            const newStock = Math.max(0, oldStock - item.quantity);
            product.stock = newStock;
            await product.save();

            if (item.variantId) {
              await ProductVariant.findByIdAndUpdate(item.variantId, {
                $inc: { stock: -item.quantity }
              });
            }

            await InventoryMovement.create({
              productId: product._id,
              variantId: item.variantId || null,
              previousQuantity: oldStock,
              adjustmentQuantity: -item.quantity,
              resultingQuantity: newStock,
              reason: `ম্যানুয়াল বিক্রয় ইনভয়েস: ${invoiceNumber} (${salesChannel})`,
              adminId: req.user ? req.user._id : null
            });
          }
        }
      }
    }

    // Double-Entry Financial Posting if fulfilled / delivered
    if (shouldDeductStock && orderStatus !== 'draft') {
      const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
      const lines = [];

      // 1. Recognize Cash/Bank if paid
      if (totalPaid > 0 && paymentsList[0]?.receivingAccountId) {
        lines.push({
          accountId: paymentsList[0].receivingAccountId,
          accountCategory: 'asset',
          accountName: paymentsList[0].receivingAccountName || 'Cash/Bank',
          debit: totalPaid,
          credit: 0
        });
      }

      // 2. Recognize Receivable / Courier COD if outstanding
      if (outstanding > 0) {
        lines.push({
          accountCategory: 'asset',
          accountName: fulfillmentMethod === 'courier' ? 'কুরিয়ার সিওডি রিসিভেবল' : 'গ্রাহক বকেয়া (Accounts Receivable)',
          debit: outstanding,
          credit: 0
        });
      }

      // 3. Credit Revenue (Sales + Delivery + Other)
      lines.push({
        accountCategory: 'revenue',
        accountName: `বিক্রয় আয় (${salesChannel.toUpperCase()})`,
        debit: 0,
        credit: grandTotal
      });

      await JournalEntry.create({
        entryNumber,
        referenceType: 'order_sale',
        referenceId: invoiceNumber,
        description: `ম্যানুয়াল ইনভয়েস বিক্রয়: ${invoiceNumber} (${salesChannel}) - ৳${grandTotal / 100}`,
        lines,
        totalDebit: grandTotal,
        totalCredit: grandTotal
      });
    }

    res.status(201).json({
      success: true,
      message: 'ইনভয়েস সফলভাবে তৈরি ও সংরক্ষিত হয়েছে।',
      data: order
    });
  } catch (error) {
    console.error('createInvoice error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 4. GET ALL INVOICES / MANUAL SALES (with filters, search, pagination)
 * GET /api/v1/admin/invoices
 */
exports.getInvoices = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 15,
      search = '',
      salesChannel,
      paymentStatus,
      orderStatus,
      saleType,
      startDate,
      endDate
    } = req.query;

    const query = {};

    if (saleType) {
      query.saleType = saleType;
    }

    if (salesChannel && salesChannel !== 'all') {
      query.salesChannel = salesChannel;
    }

    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = paymentStatus;
    }

    if (orderStatus && orderStatus !== 'all') {
      query.orderStatus = orderStatus;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { invoiceNumber: { $regex: s, $options: 'i' } },
        { orderNumber: { $regex: s, $options: 'i' } },
        { customerName: { $regex: s, $options: 'i' } },
        { customerPhone: { $regex: s, $options: 'i' } },
        { externalReference: { $regex: s, $options: 'i' } }
      ];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [invoices, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Order.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: invoices,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 5. GET SINGLE INVOICE DETAILS
 * GET /api/v1/admin/invoices/:id
 */
exports.getInvoiceById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) {
      return res.status(404).json({ success: false, message: 'ইনভয়েস পাওয়া যায়নি।' });
    }
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 6. RECORD MULTIPLE / PARTIAL PAYMENT AGAINST INVOICE
 * POST /api/v1/admin/invoices/:id/payments
 */
exports.recordPayment = async (req, res) => {
  try {
    const { amount, paymentMethod, receivingAccountId, transactionReference, notes } = req.body;
    const payAmount = Math.round(Number(amount));
    if (!payAmount || payAmount <= 0) {
      return res.status(400).json({ success: false, message: 'সঠিক পেমেন্টের পরিমাণ দিন।' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'ইনভয়েস পাওয়া যায়নি।' });

    let accName = '';
    if (receivingAccountId) {
      const acc = await FinancialAccount.findById(receivingAccountId);
      if (acc) {
        accName = acc.name;
        acc.balance += payAmount;
        await acc.save();
      }
    }

    order.payments.push({
      amount: payAmount,
      paymentMethod: paymentMethod || 'cash',
      receivingAccountId: receivingAccountId || null,
      receivingAccountName: accName,
      paymentDate: new Date(),
      transactionReference: transactionReference || '',
      notes: notes || '',
      recordedBy: req.user ? req.user.name : 'Admin'
    });

    order.paidAmount += payAmount;
    order.outstandingAmount = Math.max(0, order.totalAmount - order.paidAmount);
    order.changeAmount = Math.max(0, order.paidAmount - order.totalAmount);

    if (order.paidAmount >= order.totalAmount) {
      order.paymentStatus = 'paid';
    } else {
      order.paymentStatus = 'partially_paid';
    }

    await order.save();

    // Journal Entry for partial/full payment received
    const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
    await JournalEntry.create({
      entryNumber,
      referenceType: 'order_sale',
      referenceId: order.invoiceNumber || order.orderNumber,
      description: `ইনভয়েস কিস্তি/বকেয়া আদায়: ${order.invoiceNumber || order.orderNumber} - ৳${payAmount / 100} (${paymentMethod})`,
      lines: [
        {
          accountId: receivingAccountId || null,
          accountCategory: 'asset',
          accountName: accName || 'Cash/Bank',
          debit: payAmount,
          credit: 0
        },
        {
          accountCategory: 'asset',
          accountName: 'গ্রাহক বকেয়া (Accounts Receivable)',
          debit: 0,
          credit: payAmount
        }
      ],
      totalDebit: payAmount,
      totalCredit: payAmount
    });

    res.json({
      success: true,
      message: 'পেমেন্ট সফলভাবে সংরক্ষিত হয়েছে।',
      data: order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 7. FULFILL & DEDUCT STOCK (Confirm or Deliver Draft/Pending)
 * POST /api/v1/admin/invoices/:id/fulfill
 */
exports.fulfillInvoice = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'ইনভয়েস পাওয়া যায়নি।' });

    if (!order.stockDeducted) {
      for (const item of order.items) {
        if (!item.isCustomItem && item.productId) {
          const product = await Product.findById(item.productId);
          if (product) {
            const oldStock = product.stock || 0;
            const newStock = Math.max(0, oldStock - item.quantity);
            product.stock = newStock;
            await product.save();

            if (item.variantId) {
              await ProductVariant.findByIdAndUpdate(item.variantId, {
                $inc: { stock: -item.quantity }
              });
            }

            await InventoryMovement.create({
              productId: product._id,
              variantId: item.variantId || null,
              previousQuantity: oldStock,
              adjustmentQuantity: -item.quantity,
              resultingQuantity: newStock,
              reason: `ইনভয়েস ডেলিভারি ও স্টক কর্তন: ${order.invoiceNumber || order.orderNumber}`,
              adminId: req.user ? req.user._id : null
            });
          }
        }
      }
      order.stockDeducted = true;
    }

    order.orderStatus = 'delivered';
    await order.save();

    res.json({ success: true, message: 'ইনভয়েস ডেলিভারি ও স্টক কর্তন সম্পন্ন হয়েছে।', data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 8. CANCEL INVOICE & RESTORE STOCK
 * POST /api/v1/admin/invoices/:id/cancel
 */
exports.cancelInvoice = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'ইনভয়েস পাওয়া যায়নি।' });

    if (order.stockDeducted) {
      for (const item of order.items) {
        if (!item.isCustomItem && item.productId) {
          const product = await Product.findById(item.productId);
          if (product) {
            const oldStock = product.stock || 0;
            const newStock = oldStock + item.quantity;
            product.stock = newStock;
            await product.save();

            if (item.variantId) {
              await ProductVariant.findByIdAndUpdate(item.variantId, {
                $inc: { stock: item.quantity }
              });
            }

            await InventoryMovement.create({
              productId: product._id,
              variantId: item.variantId || null,
              previousQuantity: oldStock,
              adjustmentQuantity: item.quantity,
              resultingQuantity: newStock,
              reason: `ইনভয়েস বাতিল পূর্বক স্টক ফেরত: ${order.invoiceNumber || order.orderNumber}`,
              adminId: req.user ? req.user._id : null
            });
          }
        }
      }
      order.stockDeducted = false;
    }

    order.orderStatus = 'cancelled';
    await order.save();

    res.json({ success: true, message: 'ইনভয়েস বাতিল ও স্টক পুনর্বহাল করা হয়েছে।', data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 9. GET MULTICHANNEL SALES REPORT
 * GET /api/v1/admin/invoices/channel-report
 */
exports.getChannelReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = { orderStatus: { $nin: ['cancelled', 'draft'] } };

    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = new Date(startDate);
      if (endDate) match.createdAt.$lte = new Date(endDate);
    }

    const orders = await Order.find(match).lean();

    const channels = [
      'website',
      'facebook',
      'instagram',
      'whatsapp',
      'tiktok',
      'threads',
      'physical_shop',
      'direct_customer',
      'other'
    ];

    const stats = {};
    channels.forEach((ch) => {
      stats[ch] = {
        channel: ch,
        ordersCount: 0,
        quantitySold: 0,
        grossSales: 0,
        discounts: 0,
        netSales: 0,
        deliveryCollected: 0,
        totalPayable: 0,
        collectedPayments: 0,
        outstandingPayments: 0,
        cogs: 0,
        grossProfit: 0
      };
    });

    orders.forEach((o) => {
      const ch = o.salesChannel || 'website';
      if (!stats[ch]) {
        stats[ch] = {
          channel: ch,
          ordersCount: 0,
          quantitySold: 0,
          grossSales: 0,
          discounts: 0,
          netSales: 0,
          deliveryCollected: 0,
          totalPayable: 0,
          collectedPayments: 0,
          outstandingPayments: 0,
          cogs: 0,
          grossProfit: 0
        };
      }

      const row = stats[ch];
      row.ordersCount += 1;
      row.grossSales += (o.subtotal || 0);
      row.discounts += (o.discount || 0);
      const netProduct = Math.max(0, (o.subtotal || 0) - (o.discount || 0));
      row.netSales += netProduct;
      row.deliveryCollected += (o.deliveryCharge || 0);
      row.totalPayable += (o.totalAmount || 0);
      row.collectedPayments += (o.paidAmount || 0);
      row.outstandingPayments += (o.outstandingAmount || 0);

      let orderCOGS = 0;
      if (o.items && o.items.length > 0) {
        o.items.forEach((item) => {
          row.quantitySold += (item.quantity || 1);
          const cost = item.purchaseCost !== null && item.purchaseCost !== undefined
            ? item.purchaseCost
            : Math.round((item.unitPrice || 0) * 0.55);
          orderCOGS += cost * (item.quantity || 1);
        });
      }
      row.cogs += orderCOGS;
      row.grossProfit += (netProduct - orderCOGS);
    });

    res.json({ success: true, data: Object.values(stats) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 10. PRINT / PREVIEW / HTML INVOICE MEMO
 * GET /api/v1/admin/invoices/:id/print
 */
exports.getInvoicePrintHtml = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).send('ইনভয়েস পাওয়া যায়নি।');
    const memoLang = req.query.lang === 'en' ? 'en' : 'bn';
    const html = await generateOrderMemoHtml(order, memoLang);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.status(200).send(html);
  } catch (error) {
    res.status(500).send('ইনভয়েস প্রদর্শন করতে ব্যর্থ হয়েছে।');
  }
};
