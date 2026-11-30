const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const { Product, ProductVariant, Category, Order, InventoryMovement, Purchase, Review } = require('../models');
const { checkUserPermission } = require('../middleware/authMiddleware');
const { logActivity } = require('../utils/activityLogger');

// Helper to sanitize slug
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Safe BDT to Poisha converter (1 BDT = 100 poisha)
const toPoisha = (bdt) => {
  if (bdt === null || bdt === undefined || bdt === '') return null;
  const num = typeof bdt === 'string' ? parseFloat(bdt) : bdt;
  if (isNaN(num)) return null;
  return Math.round(num * 100);
};

/**
 * GET /api/v1/admin/products
 * List products with filters, search, and pagination
 */
exports.getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const { search, category, status, sort } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { sku: { $regex: search.trim(), $options: 'i' } }
      ];
    }

    if (category) {
      filter.categoryId = category;
    }

    if (status && ['active', 'draft', 'archived'].includes(status)) {
      filter.status = status;
    } else {
      filter.status = { $ne: 'deleted' };
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price-asc') sortOption = { regularPrice: 1 };
    if (sort === 'price-desc') sortOption = { regularPrice: -1 };
    if (sort === 'name-asc') sortOption = { name: 1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };

    const [total, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter)
        .populate('categoryId', 'name slug')
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    // Fetch variants and calculate total stock for each product
    const productIds = products.map((p) => p._id);
    const variants = await ProductVariant.find({ productId: { $in: productIds } }).lean();

    const variantMap = {};
    const stockMap = {};

    variants.forEach((v) => {
      const pid = v.productId.toString();
      if (!variantMap[pid]) variantMap[pid] = [];
      variantMap[pid].push(v);
      stockMap[pid] = (stockMap[pid] || 0) + (v.stock || 0);
    });

    const canReadCost = checkUserPermission(req, 'inventory.cost.read');

    const enriched = products.map((p) => {
      const item = {
        ...p,
        variants: variantMap[p._id.toString()] || [],
        totalStock: stockMap[p._id.toString()] || 0
      };
      if (!canReadCost) {
        delete item.purchaseCost;
        if (item.variants) {
          item.variants = item.variants.map(v => {
            const vCopy = { ...v };
            delete vCopy.purchaseCost;
            return vCopy;
          });
        }
      }
      return item;
    });

    return res.status(200).json({
      success: true,
      data: enriched,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/admin/products/:id
 * Get single product by ID with category and variants
 */
exports.getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findOne({ _id: id, status: { $ne: 'deleted' } }).populate('categoryId', 'name slug').lean();
    if (!product) {
      return res.status(404).json({ success: false, message: 'পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    const canReadCost = checkUserPermission(req, 'inventory.cost.read');
    if (!canReadCost) {
      delete product.purchaseCost;
    }

    const variants = await ProductVariant.find({ productId: id }).lean();
    const sanitizedVariants = canReadCost ? variants : variants.map(v => {
      const vCopy = { ...v };
      delete vCopy.purchaseCost;
      return vCopy;
    });

    return res.status(200).json({
      success: true,
      data: {
        ...product,
        variants: sanitizedVariants
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/products
 * Create product with variants
 */
exports.createProduct = async (req, res, next) => {
  try {
    const {
      name,
      nameEn,
      sku,
      slug,
      categoryId,
      productType,
      productTypeEn,
      description,
      descriptionEn,
      fabricType,
      fabricTypeEn,
      regularPrice, // in BDT or poisha
      salePrice,
      purchaseCost,
      sellingUnit,
      images,
      customizationEnabled,
      featured,
      status,
      seoTitle,
      seoDescription,
      variants
    } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'পণ্যের নাম আবশ্যক।' });
    }

    if (!sku || typeof sku !== 'string' || !sku.trim()) {
      return res.status(400).json({ success: false, message: 'পণ্যের কোড (SKU) আবশ্যক।' });
    }

    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'ক্যাটাগরি নির্বাচন করা আবশ্যক।' });
    }

    const categoryExists = await Category.findById(categoryId);
    if (!categoryExists) {
      return res.status(400).json({ success: false, message: 'নির্বাচিত ক্যাটাগরিটি খুঁজে পাওয়া যায়নি।' });
    }

    const cleanSku = sku.trim().toUpperCase();
    const existingSku = await Product.findOne({ sku: cleanSku });
    if (existingSku) {
      return res.status(400).json({ success: false, message: 'এই SKU কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে।' });
    }

    let finalSlug = slug ? generateSlug(slug) : generateSlug(name);
    if (!finalSlug) finalSlug = `prod-${Date.now()}`;
    const existingSlug = await Product.findOne({ slug: finalSlug });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    // Price handling: Admin sends BDT numbers (e.g. 1500) or poisha
    const regPoisha = req.body.isPoisha ? Number(regularPrice) : toPoisha(regularPrice);
    if (regPoisha === null || isNaN(regPoisha) || regPoisha < 0) {
      return res.status(400).json({ success: false, message: 'সঠিক বিক্রয়মূল্য নির্ধারণ করুন।' });
    }

    let salePoisha = req.body.isPoisha ? (salePrice ? Number(salePrice) : null) : toPoisha(salePrice);
    if (salePoisha !== null && salePoisha > regPoisha) {
      return res.status(400).json({ success: false, message: 'ছাড়ের মূল্য বিক্রয়মূল্যের চেয়ে বেশি হতে পারে না।' });
    }

    const costPoisha = req.body.isPoisha ? (purchaseCost ? Number(purchaseCost) : 0) : (toPoisha(purchaseCost) || 0);

    const validImages = Array.isArray(images)
      ? images.filter((img) => typeof img === 'string' && img.trim() && !img.includes('placeholder'))
      : [];

    const finalStatus = ['draft', 'active', 'archived'].includes(status) ? status : 'draft';

    // Require three genuine product photos before publishing newly created products
    if (finalStatus === 'active' && validImages.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'নতুন পণ্য সক্রিয় (Active) অবস্থায় প্রকাশ করার জন্য কমপক্ষে ৩টি আসল ছবি আবশ্যক।'
      });
    }

    const product = await Product.create({
      name: name.trim(),
      nameEn: typeof nameEn === 'string' ? nameEn.trim() : '',
      slug: finalSlug,
      sku: cleanSku,
      categoryId,
      productType: ['ready-made', 'unstitched', 'custom-made'].includes(productType) ? productType : 'ready-made',
      productTypeEn: typeof productTypeEn === 'string' ? productTypeEn.trim() : '',
      description: typeof description === 'string' ? description.trim() : '',
      descriptionEn: typeof descriptionEn === 'string' ? descriptionEn.trim() : '',
      fabricType: typeof fabricType === 'string' ? fabricType.trim() : '',
      fabricTypeEn: typeof fabricTypeEn === 'string' ? fabricTypeEn.trim() : '',
      regularPrice: regPoisha,
      salePrice: salePoisha,
      purchaseCost: costPoisha,
      sellingUnit: ['piece', 'yard', 'meter'].includes(sellingUnit) ? sellingUnit : 'piece',
      images: Array.isArray(images) ? images.filter((img) => typeof img === 'string') : [],
      customizationEnabled: Boolean(customizationEnabled),
      featured: Boolean(featured),
      status: finalStatus,
      seoTitle: typeof seoTitle === 'string' ? seoTitle.trim() : '',
      seoDescription: typeof seoDescription === 'string' ? seoDescription.trim() : ''
    });

    // Create variants if provided
    let createdVariants = [];
    if (Array.isArray(variants) && variants.length > 0) {
      const variantDocs = variants.map((v, i) => {
        const vSku = v.sku ? v.sku.trim().toUpperCase() : `${cleanSku}-V${i + 1}`;
        const vPrice = v.priceOverride ? (req.body.isPoisha ? Number(v.priceOverride) : toPoisha(v.priceOverride)) : null;
        return {
          productId: product._id,
          sku: vSku,
          size: v.size ? v.size.trim() : '',
          sizeEn: v.sizeEn ? v.sizeEn.trim() : (v.size ? v.size.trim() : ''),
          color: v.color ? v.color.trim() : '',
          colorEn: v.colorEn ? v.colorEn.trim() : (v.color ? v.color.trim() : ''),
          colorCode: v.colorCode ? v.colorCode.trim() : '',
          priceOverride: vPrice,
          stock: Math.max(0, parseInt(v.stock, 10) || 0),
          reservedStock: 0,
          isActive: v.isActive !== false
        };
      });

      createdVariants = await ProductVariant.insertMany(variantDocs);
    } else {
      // Create default single variant
      const defaultVariant = await ProductVariant.create({
        productId: product._id,
        sku: `${cleanSku}-DEFAULT`,
        size: '',
        color: '',
        stock: Math.max(0, parseInt(req.body.stock, 10) || 10),
        reservedStock: 0,
        isActive: true
      });
      createdVariants = [defaultVariant];
    }

    return res.status(201).json({
      success: true,
      message: 'পণ্য সফলভাবে তৈরি হয়েছে।',
      data: {
        ...product.toObject(),
        variants: createdVariants
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/admin/products/:id
 * Update product and synchronize variants
 */
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findOne({ _id: id, status: { $ne: 'deleted' } });
    if (!product) {
      return res.status(404).json({ success: false, message: 'পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    const {
      name,
      nameEn,
      sku,
      slug,
      categoryId,
      productType,
      productTypeEn,
      description,
      descriptionEn,
      fabricType,
      fabricTypeEn,
      regularPrice,
      salePrice,
      purchaseCost,
      sellingUnit,
      images,
      customizationEnabled,
      featured,
      status,
      seoTitle,
      seoDescription,
      variants
    } = req.body;

    const updates = {};

    if (name && typeof name === 'string') updates.name = name.trim();

    if (sku && typeof sku === 'string') {
      const cleanSku = sku.trim().toUpperCase();
      const duplicateSku = await Product.findOne({ sku: cleanSku, _id: { $ne: id } });
      if (duplicateSku) {
        return res.status(400).json({ success: false, message: 'এই SKU কোডটি ইতিমধ্যে অন্য পণ্যে ব্যবহৃত হয়েছে।' });
      }
      updates.sku = cleanSku;
    }

    if (slug && typeof slug === 'string') {
      const newSlug = generateSlug(slug);
      const duplicateSlug = await Product.findOne({ slug: newSlug, _id: { $ne: id } });
      if (duplicateSlug) {
        return res.status(400).json({ success: false, message: 'এই স্লাগটি অন্য পণ্যে ব্যবহৃত হয়েছে।' });
      }
      updates.slug = newSlug;
    }

    if (categoryId) {
      const cat = await Category.findById(categoryId);
      if (!cat) {
        return res.status(400).json({ success: false, message: 'ক্যাটাগরিটি খুঁজে পাওয়া যায়নি।' });
      }
      updates.categoryId = categoryId;
    }

    if (productType && ['ready-made', 'unstitched', 'custom-made'].includes(productType)) {
      updates.productType = productType;
    }
    if (productTypeEn !== undefined) updates.productTypeEn = typeof productTypeEn === 'string' ? productTypeEn.trim() : '';

    if (nameEn !== undefined) updates.nameEn = typeof nameEn === 'string' ? nameEn.trim() : '';
    if (description !== undefined) updates.description = description ? description.trim() : '';
    if (descriptionEn !== undefined) updates.descriptionEn = typeof descriptionEn === 'string' ? descriptionEn.trim() : '';
    if (fabricType !== undefined) updates.fabricType = fabricType ? fabricType.trim() : '';
    if (fabricTypeEn !== undefined) updates.fabricTypeEn = typeof fabricTypeEn === 'string' ? fabricTypeEn.trim() : '';

    if (regularPrice !== undefined) {
      const regPoisha = req.body.isPoisha ? Number(regularPrice) : toPoisha(regularPrice);
      if (regPoisha !== null && regPoisha >= 0) {
        updates.regularPrice = regPoisha;
      }
    }

    if (salePrice !== undefined) {
      const currentReg = updates.regularPrice || product.regularPrice;
      const salePoisha = req.body.isPoisha ? (salePrice ? Number(salePrice) : null) : toPoisha(salePrice);
      if (salePoisha !== null && salePoisha > currentReg) {
        return res.status(400).json({ success: false, message: 'ছাড়ের মূল্য বিক্রয়মূল্যের চেয়ে বেশি হতে পারে না।' });
      }
      updates.salePrice = salePoisha;
    }

    if (purchaseCost !== undefined) {
      updates.purchaseCost = req.body.isPoisha ? Number(purchaseCost) : (toPoisha(purchaseCost) || 0);
    }

    if (sellingUnit && ['piece', 'yard', 'meter'].includes(sellingUnit)) {
      updates.sellingUnit = sellingUnit;
    }

    if (Array.isArray(images)) {
      updates.images = images.filter((img) => typeof img === 'string');
    }

    if (customizationEnabled !== undefined) updates.customizationEnabled = Boolean(customizationEnabled);
    if (featured !== undefined) updates.featured = Boolean(featured);
    if (status && ['draft', 'active', 'archived'].includes(status)) updates.status = status;
    if (seoTitle !== undefined) updates.seoTitle = seoTitle ? seoTitle.trim() : '';
    if (seoDescription !== undefined) updates.seoDescription = seoDescription ? seoDescription.trim() : '';

    const updatedProduct = await Product.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });

    // Synchronize variants if provided
    if (Array.isArray(variants)) {
      for (const v of variants) {
        const vPrice = v.priceOverride ? (req.body.isPoisha ? Number(v.priceOverride) : toPoisha(v.priceOverride)) : null;
        if (v._id) {
          // Update existing variant
          await ProductVariant.findByIdAndUpdate(v._id, {
            $set: {
              sku: v.sku ? v.sku.trim().toUpperCase() : undefined,
              size: v.size ? v.size.trim() : '',
              sizeEn: v.sizeEn ? v.sizeEn.trim() : (v.size ? v.size.trim() : ''),
              color: v.color ? v.color.trim() : '',
              colorEn: v.colorEn ? v.colorEn.trim() : (v.color ? v.color.trim() : ''),
              colorCode: v.colorCode ? v.colorCode.trim() : '',
              priceOverride: vPrice,
              stock: Math.max(0, parseInt(v.stock, 10) || 0),
              isActive: v.isActive !== false
            }
          });
        } else {
          // Add new variant
          const newSku = v.sku ? v.sku.trim().toUpperCase() : `${updatedProduct.sku}-${Date.now().toString().slice(-4)}`;
          await ProductVariant.create({
            productId: id,
            sku: newSku,
            size: v.size ? v.size.trim() : '',
            sizeEn: v.sizeEn ? v.sizeEn.trim() : (v.size ? v.size.trim() : ''),
            color: v.color ? v.color.trim() : '',
            colorEn: v.colorEn ? v.colorEn.trim() : (v.color ? v.color.trim() : ''),
            colorCode: v.colorCode ? v.colorCode.trim() : '',
            priceOverride: vPrice,
            stock: Math.max(0, parseInt(v.stock, 10) || 0),
            reservedStock: 0,
            isActive: v.isActive !== false
          });
        }
      }
    }

    const allVariants = await ProductVariant.find({ productId: id }).lean();

    return res.status(200).json({
      success: true,
      message: 'পণ্য সফলভাবে হালনাগাদ করা হয়েছে।',
      data: {
        ...updatedProduct.toObject(),
        variants: allVariants
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/admin/products/:id/status
 * Quick toggle status
 */
exports.updateProductStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['draft', 'active', 'archived'].includes(status)) {
      return res.status(400).json({ success: false, message: 'সঠিক স্ট্যাটাস নির্বাচন করুন।' });
    }

    const product = await Product.findByIdAndUpdate(id, { $set: { status } }, { new: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    return res.status(200).json({
      success: true,
      message: 'পণ্যের স্ট্যাটাস সফলভাবে পরিবর্তিত হয়েছে।',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/products/:id/duplicate
 * Duplicate product as draft
 */
exports.duplicateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const original = await Product.findOne({ _id: id, status: { $ne: 'deleted' } }).lean();
    if (!original) {
      return res.status(404).json({ success: false, message: 'মূল পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    const timestamp = Date.now().toString().slice(-4);
    const newSku = `${original.sku}-COPY-${timestamp}`;
    const newSlug = `${original.slug}-copy-${timestamp}`;

    delete original._id;
    delete original.createdAt;
    delete original.updatedAt;

    const duplicated = await Product.create({
      ...original,
      name: `${original.name} (কপি)`,
      sku: newSku,
      slug: newSlug,
      status: 'draft'
    });

    // Duplicate variants
    const originalVariants = await ProductVariant.find({ productId: id }).lean();
    if (originalVariants.length > 0) {
      const newVariants = originalVariants.map((v, i) => {
        delete v._id;
        delete v.createdAt;
        delete v.updatedAt;
        return {
          ...v,
          productId: duplicated._id,
          sku: `${newSku}-V${i + 1}`,
          reservedStock: 0
        };
      });
      await ProductVariant.insertMany(newVariants);
    }

    return res.status(201).json({
      success: true,
      message: 'পণ্যটির সফল প্রতিলিপি তৈরি হয়েছে (ড্রাফট হিসেবে সংরক্ষিত)।',
      data: duplicated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/products/:id/archive
 * Archive product - removes product from storefront and disables active selling
 */
exports.archiveProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findOne({ _id: id, status: { $ne: 'deleted' } });
    if (!product) {
      return res.status(404).json({ success: false, message: 'পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    if (product.status === 'archived') {
      return res.status(200).json({
        success: true,
        archived: true,
        message: 'পণ্যটি ইতিমধ্যে আর্কাইভ করা রয়েছে।'
      });
    }

    product.status = 'archived';
    await product.save();

    logActivity({
      userId: req.user?._id,
      userName: req.user?.name,
      module: 'products',
      action: 'archive',
      entityId: product._id,
      entityName: product.name,
      description: `পণ্য '${product.name}' (${product.sku}) সফলভাবে আর্কাইভ করা হয়েছে।`,
      req
    });

    return res.status(200).json({
      success: true,
      archived: true,
      message: 'পণ্যটি সফলভাবে আর্কাইভ করা হয়েছে এবং স্টোরফ্রন্ট থেকে অপসারিত হয়েছে।',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/products/:id/restore
 * Restore archived product back into active/draft catalog
 */
exports.restoreProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findOne({ _id: id, status: 'archived' });
    if (!product) {
      return res.status(404).json({ success: false, message: 'আর্কাইভকৃত পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    const targetStatus = (product.images && product.images.length >= 3) ? 'active' : 'draft';
    product.status = targetStatus;
    await product.save();

    logActivity({
      userId: req.user?._id,
      userName: req.user?.name,
      module: 'products',
      action: 'restore',
      entityId: product._id,
      entityName: product.name,
      description: `আর্কাইভকৃত পণ্য '${product.name}' (${product.sku}) '${targetStatus}' হিসেবে পুনরুদ্ধার করা হয়েছে।`,
      req
    });

    return res.status(200).json({
      success: true,
      restored: true,
      status: targetStatus,
      message: `পণ্যটি সফলভাবে '${targetStatus === 'active' ? 'Active' : 'Draft'}' হিসেবে পুনরুদ্ধার করা হয়েছে।`,
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/admin/products/:id
 * Permanently delete or operationally remove product from catalog.
 *
 * Rules:
 *  1. Checks if product has remaining stock. If total stock > 0, deletion is rejected
 *     requiring inventory adjustment to 0 before destructive deletion.
 *  2. Checks protected historical dependencies:
 *     - Previous customer orders (Order.items.productId)
 *     - Purchases (Purchase.items.productId)
 *     - Inventory movements (InventoryMovement.productId)
 *     - Reviews (Review.productId)
 *  3. If protected dependencies exist:
 *     - Sets explicit deleted state (status: 'deleted', deletedAt: new Date()), marks variants inactive & deletedAt.
 *     - Preserves all historical records, order snapshots, invoices, accounting journals, financial reports, SKUs and prices.
 *     - Deleted product immediately disappears from normal management, storefront, search, category, checkout.
 *  4. If NO protected dependencies exist:
 *     - Permanently removes Product and ProductVariant documents.
 *     - Safely cleans up exclusively owned media from uploads/products if not referenced by other products.
 *  5. Never silently performs an archive operation when deletion is requested.
 */
exports.deleteProduct = async (req, res, next) => {
  let session = null;
  let useTransaction = false;

  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product || product.status === 'deleted') {
      return res.status(404).json({ success: false, message: 'পণ্যটি খুঁজে পাওয়া যায়নি।' });
    }

    // 1. Check remaining stock across all variants
    const variants = await ProductVariant.find({ productId: id });
    const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
    const reservedStock = variants.reduce((sum, v) => sum + (v.reservedStock || 0), 0);

    if (totalStock > 0 || reservedStock > 0) {
      return res.status(400).json({
        success: false,
        message: `পণ্যটিতে এখনও ${totalStock} টি স্টক অবশিষ্ট রয়েছে${reservedStock > 0 ? ` (${reservedStock} টি সংরক্ষিত)` : ''}। স্থায়ীভাবে মুছে ফেলার পূর্বে ইনভেন্টরি সেকশন থেকে স্টক অ্যাডজাস্টমেন্ট করে স্টক শূন্য (০) করুন।`
      });
    }

    // 2. Check protected historical dependencies
    const [hasOrders, hasPurchases, hasMovements, hasReviews] = await Promise.all([
      Order.exists({ 'items.productId': id }),
      Purchase.exists({ 'items.productId': id }),
      InventoryMovement.exists({ productId: id }),
      Review.exists({ productId: id })
    ]);

    const hasProtectedDependencies = Boolean(hasOrders || hasPurchases || hasMovements || hasReviews);

    // Try starting a transaction for atomicity if supported
    try {
      session = await mongoose.startSession();
      session.startTransaction();
      useTransaction = true;
    } catch (e) {
      session = null;
      useTransaction = false;
    }

    const sessionOpts = useTransaction ? { session } : {};

    if (hasProtectedDependencies) {
      // Historical dependencies exist: apply explicit deleted state to preserve referential integrity
      product.status = 'deleted';
      product.deletedAt = new Date();
      await product.save(sessionOpts);

      await ProductVariant.updateMany(
        { productId: id },
        { $set: { isActive: false, deletedAt: new Date() } },
        sessionOpts
      );

      if (useTransaction) {
        await session.commitTransaction();
        session.endSession();
      }

      logActivity({
        userId: req.user?._id,
        userName: req.user?.name,
        module: 'products',
        action: 'delete',
        entityId: product._id,
        entityName: product.name,
        description: `পণ্য '${product.name}' (${product.sku}) সফলভাবে স্থায়ীভাবে মুছে ফেলা হয়েছে (ঐতিহাসিক রেকর্ড সংরক্ষিত)।`,
        req
      });

      return res.status(200).json({
        success: true,
        deleted: true,
        permanent: true,
        message: 'পণ্যটি স্থায়ীভাবে মুছে ফেলা হয়েছে এবং ক্যাটালগ থেকে সম্পূর্ণ অপসারিত হয়েছে।'
      });
    }

    // No protected dependencies exist: perform physical destructive deletion
    // 1. Delete ProductVariants
    await ProductVariant.deleteMany({ productId: id }, sessionOpts);

    // 2. Delete Product
    await Product.findByIdAndDelete(id, sessionOpts);

    if (useTransaction) {
      await session.commitTransaction();
      session.endSession();
    }

    // 3. Remove exclusively owned media where safe
    if (Array.isArray(product.images) && product.images.length > 0) {
      for (const imgPath of product.images) {
        if (typeof imgPath === 'string' && imgPath.startsWith('/uploads/products/')) {
          try {
            const isUsedElsewhere = await Product.exists({ images: imgPath });
            if (!isUsedElsewhere) {
              const fullPath = path.join(__dirname, '../../', imgPath);
              if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
              }
            }
          } catch (fileErr) {
            console.error('[MediaCleanup] Error removing media file:', fileErr.message);
          }
        }
      }
    }

    logActivity({
      userId: req.user?._id,
      userName: req.user?.name,
      module: 'products',
      action: 'delete',
      entityId: product._id,
      entityName: product.name,
      description: `পণ্য '${product.name}' (${product.sku}) এবং এর সকল ভ্যারিয়েন্ট স্থায়ীভাবে ডাটাবেজ থেকে মুছে ফেলা হয়েছে।`,
      req
    });

    return res.status(200).json({
      success: true,
      deleted: true,
      permanent: true,
      message: 'পণ্য এবং এর সকল ভ্যারিয়েন্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।'
    });
  } catch (error) {
    if (useTransaction && session) {
      await session.abortTransaction();
      session.endSession();
    }
    next(error);
  }
};
