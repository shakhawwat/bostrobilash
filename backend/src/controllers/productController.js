const { Product, ProductVariant, Category } = require('../models');

// Helper to escape regex special characters to prevent ReDoS / regex injection
function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

/**
 * Public Product Listing API
 * GET /api/v1/products
 */
exports.getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const query = { status: 'active' };

    // 1. Category filter by slug or ObjectId
    if (req.query.category) {
      const categoryParam = String(req.query.category).trim();
      if (categoryParam.match(/^[0-9a-fA-F]{24}$/)) {
        query.categoryId = categoryParam;
      } else {
        const cat = await Category.findOne({ slug: categoryParam, isActive: true }).select('_id');
        if (cat) {
          query.categoryId = cat._id;
        } else {
          // Non-existent category returns empty result safely
          return res.status(200).json({
            success: true,
            data: [],
            pagination: { page, limit, total: 0, totalPages: 0 }
          });
        }
      }
    }

    // 2. Safe text search
    if (req.query.search && typeof req.query.search === 'string') {
      const sanitized = escapeRegex(req.query.search.trim());
      if (sanitized) {
        query.$or = [
          { name: { $regex: sanitized, $options: 'i' } },
          { description: { $regex: sanitized, $options: 'i' } },
          { sku: { $regex: sanitized, $options: 'i' } },
          { fabricType: { $regex: sanitized, $options: 'i' } }
        ];
      }
    }

    // 3. Product Type filter
    if (req.query.productType && ['ready-made', 'unstitched', 'custom-made'].includes(req.query.productType)) {
      query.productType = req.query.productType;
    }

    // 4. Featured filter
    if (req.query.featured === 'true') {
      query.featured = true;
    }

    // 5. On Sale filter
    if (req.query.onSale === 'true') {
      query.salePrice = { $ne: null };
      query.$expr = { $lt: ['$salePrice', '$regularPrice'] };
    }

    // 6. Price filters (integer poisha)
    const minPrice = parseInt(req.query.minPrice, 10);
    const maxPrice = parseInt(req.query.maxPrice, 10);

    if (!isNaN(minPrice) || !isNaN(maxPrice)) {
      const priceConditions = [];

      if (!isNaN(minPrice) && !isNaN(maxPrice)) {
        priceConditions.push(
          { salePrice: { $ne: null, $gte: minPrice, $lte: maxPrice } },
          { salePrice: null, regularPrice: { $gte: minPrice, $lte: maxPrice } }
        );
      } else if (!isNaN(minPrice)) {
        priceConditions.push(
          { salePrice: { $ne: null, $gte: minPrice } },
          { salePrice: null, regularPrice: { $gte: minPrice } }
        );
      } else if (!isNaN(maxPrice)) {
        priceConditions.push(
          { salePrice: { $ne: null, $lte: maxPrice } },
          { salePrice: null, regularPrice: { $lte: maxPrice } }
        );
      }

      if (priceConditions.length > 0) {
        if (query.$or) {
          query.$and = [{ $or: query.$or }, { $or: priceConditions }];
          delete query.$or;
        } else {
          query.$or = priceConditions;
        }
      }
    }

    // 7. Variant filters (size and/or color must match the same active variant)
    const { size, color } = req.query;
    if (size || color) {
      const variantQuery = { isActive: true };
      if (size && typeof size === 'string') variantQuery.size = size.trim();
      if (color && typeof color === 'string') variantQuery.color = color.trim();

      const matchingProductIds = await ProductVariant.find(variantQuery).distinct('productId');
      query._id = { $in: matchingProductIds };
    }

    // 8. Sorting
    let sortObj = { createdAt: -1 };
    switch (req.query.sort) {
      case 'price-asc':
        sortObj = { salePrice: 1, regularPrice: 1 };
        break;
      case 'price-desc':
        sortObj = { regularPrice: -1, salePrice: -1 };
        break;
      case 'name-asc':
        sortObj = { name: 1 };
        break;
      case 'newest':
      default:
        sortObj = { createdAt: -1 };
        break;
    }

    // Execute queries
    const [products, total] = await Promise.all([
      Product.find(query)
        .select('-purchaseCost -__v')
        .populate('categoryId', 'name nameEn slug')
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public Product Details API
 * GET /api/v1/products/:slug
 */
exports.getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!slug) {
      return res.status(400).json({ success: false, message: 'স্লাগ আবশ্যক' });
    }

    const product = await Product.findOne({ slug: String(slug).toLowerCase().trim(), status: 'active' })
      .select('-purchaseCost -__v')
      .populate('categoryId', 'name nameEn slug description descriptionEn image')
      .lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'পণ্যটি পাওয়া যায়নি'
      });
    }

    // Fetch active variants for this product
    const variants = await ProductVariant.find({ productId: product._id, isActive: true })
      .select('-__v')
      .lean();

    const activeVariants = variants.map((v) => ({
      ...v,
      availableStock: Math.max(0, (v.stock || 0) - (v.reservedStock || 0))
    }));

    const availableSizes = [...new Set(activeVariants.map((v) => v.size).filter(Boolean))];
    const availableColors = [...new Set(activeVariants.map((v) => v.color).filter(Boolean))];
    const availableSizesEn = [...new Set(activeVariants.map((v) => v.sizeEn || v.size).filter(Boolean))];
    const availableColorsEn = [...new Set(activeVariants.map((v) => v.colorEn || v.color).filter(Boolean))];
    const totalAvailableStock = activeVariants.reduce((acc, v) => acc + v.availableStock, 0);

    return res.status(200).json({
      success: true,
      data: {
        ...product,
        variants: activeVariants,
        availableSizes,
        availableColors,
        availableSizesEn,
        availableColorsEn,
        totalAvailableStock
      }
    });
  } catch (error) {
    next(error);
  }
};
