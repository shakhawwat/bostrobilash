const { ProductVariant, Product, InventoryMovement } = require('../models');

/**
 * GET /api/v1/admin/inventory
 * Inventory list with stock levels, filters, and product details
 */
exports.getInventory = async (req, res, next) => {
  try {
    const { search, filter, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const variantQuery = {};

    if (filter === 'low-stock') {
      variantQuery.stock = { $gt: 0, $lte: 5 };
    } else if (filter === 'out-of-stock') {
      variantQuery.stock = { $lte: 0 };
    }

    // Populate products
    let variants = await ProductVariant.find(variantQuery)
      .populate('productId', 'name sku slug images categoryId status')
      .sort({ stock: 1, updatedAt: -1 })
      .lean();

    // If search is provided, filter by product name, product SKU, or variant SKU
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      variants = variants.filter(
        (v) =>
          v.sku.toLowerCase().includes(term) ||
          v.productId?.name?.toLowerCase().includes(term) ||
          v.productId?.sku?.toLowerCase().includes(term)
      );
    }

    const total = variants.length;
    const paginated = variants.slice(skip, skip + limitNum).map((v) => ({
      _id: v._id,
      productId: v.productId?._id,
      productName: v.productId?.name || 'পণ্য',
      productSku: v.productId?.sku || '',
      productImage: v.productId?.images && v.productId.images.length > 0 ? v.productId.images[0] : null,
      variantSku: v.sku,
      size: v.size,
      color: v.color,
      stock: v.stock,
      reservedStock: v.reservedStock || 0,
      availableStock: Math.max(0, (v.stock || 0) - (v.reservedStock || 0)),
      isActive: v.isActive,
      updatedAt: v.updatedAt
    }));

    return res.status(200).json({
      success: true,
      data: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/admin/inventory/adjust
 * Atomic conditional stock adjustment with InventoryMovement logging
 */
exports.adjustStock = async (req, res, next) => {
  try {
    const { variantId, adjustment, reason } = req.body;

    if (!variantId) {
      return res.status(400).json({ success: false, message: 'ভ্যারিয়েন্ট আইডি আবশ্যক।' });
    }

    const adjNum = parseInt(adjustment, 10);
    if (isNaN(adjNum) || adjNum === 0) {
      return res.status(400).json({ success: false, message: 'স্টক পরিবর্তনের পরিমাণ (সংখ্যা) আবশ্যক এবং শূন্য হতে পারে না।' });
    }

    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'স্টক সমন্বয়ের কারণ উল্লেখ করা আবশ্যক।' });
    }

    const currentVariant = await ProductVariant.findById(variantId);
    if (!currentVariant) {
      return res.status(404).json({ success: false, message: 'ভ্যারিয়েন্টটি খুঁজে পাওয়া যায়নি।' });
    }

    const prevStock = currentVariant.stock;
    const reserved = currentVariant.reservedStock || 0;

    // Check boundary before update
    if (prevStock + adjNum < 0) {
      return res.status(400).json({
        success: false,
        message: `স্টক শূন্যের নিচে নামানো সম্ভব নয়। বর্তমান মজুদ: ${prevStock} টি।`
      });
    }

    if (prevStock + adjNum < reserved) {
      return res.status(400).json({
        success: false,
        message: `সংরক্ষিত স্টকের চেয়ে কম করা যাবে না। সংরক্ষিত মজুদ: ${reserved} টি।`
      });
    }

    // Atomic conditional update ensuring stock never drops below minimum
    const condition = {
      _id: variantId,
      stock: { $gte: adjNum < 0 ? Math.abs(adjNum) : 0 }
    };

    const updated = await ProductVariant.findOneAndUpdate(
      condition,
      { $inc: { stock: adjNum } },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({
        success: false,
        message: 'একই সময়ে একাধিক স্টক পরিবর্তনের কারণে অপারেশনটি সম্পন্ন করা যায়নি। পুনরায় চেষ্টা করুন।'
      });
    }

    // Record inventory movement history
    const movement = await InventoryMovement.create({
      productId: updated.productId,
      variantId: updated._id,
      previousQuantity: prevStock,
      adjustmentQuantity: adjNum,
      resultingQuantity: updated.stock,
      reason: reason.trim(),
      adminId: req.session.adminId
    });

    return res.status(200).json({
      success: true,
      message: 'স্টক সফলভাবে সমন্বয় করা হয়েছে।',
      data: {
        variantId: updated._id,
        newStock: updated.stock,
        availableStock: Math.max(0, updated.stock - updated.reservedStock),
        movement
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/admin/inventory/history
 * List inventory adjustment logs
 */
exports.getInventoryHistory = async (req, res, next) => {
  try {
    const { variantId, productId, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (variantId) filter.variantId = variantId;
    if (productId) filter.productId = productId;

    const [total, movements] = await Promise.all([
      InventoryMovement.countDocuments(filter),
      InventoryMovement.find(filter)
        .populate('productId', 'name sku')
        .populate('variantId', 'sku size color')
        .populate('adminId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      data: movements,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};
