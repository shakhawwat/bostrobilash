const Product = require('../models/Product');
const ProductVariant = require('../models/ProductVariant');

// Normalize Bangla numerals to standard English numerals
const normalizeBanglaNum = (str) => {
  if (!str) return '';
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.toString().replace(/[০-৯]/g, (w) => banglaDigits.indexOf(w));
};

exports.validateCart = async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'কার্ট খালি।'
      });
    }

    const validatedItems = [];
    let subtotal = 0;
    let hasChanged = false;
    let issues = [];

    for (const item of items) {
      const { productId, variantId, quantity } = item;
      const requestedQty = Math.max(1, parseInt(quantity, 10) || 1);

      const product = await Product.findOne({ _id: productId, status: 'active' });
      if (!product) {
        hasChanged = true;
        issues.push({ productId, message: 'পণ্যটি বর্তমানে উপলভ্য নয়' });
        continue;
      }

      const variant = await ProductVariant.findOne({ _id: variantId, productId, isActive: true });
      if (!variant) {
        hasChanged = true;
        issues.push({ productId, variantId, message: 'ভেরিয়েন্টটি উপলভ্য নয়' });
        continue;
      }

      const availableStock = Math.max(0, variant.stock - (variant.reservedStock || 0));
      if (availableStock <= 0) {
        hasChanged = true;
        issues.push({ productId, variantId, message: `${product.title} স্টক আউট` });
        continue;
      }

      const effectiveQty = Math.min(requestedQty, availableStock);
      if (effectiveQty !== requestedQty) {
        hasChanged = true;
        issues.push({ productId, variantId, message: `সর্বোচ্চ ${availableStock} টি স্টক বিদ্যমান` });
      }

      // Unit price priority: variant priceOverride > product salePrice > product regularPrice
      let unitPrice = variant.priceOverride || product.salePrice || product.regularPrice;
      const itemTotal = unitPrice * effectiveQty;
      subtotal += itemTotal;

      validatedItems.push({
        productId: product._id,
        variantId: variant._id,
        title: product.name,
        name: product.name,
        slug: product.slug,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        image: (product.images && product.images.length > 0) ? product.images[0].url : '',
        unitPrice,
        quantity: effectiveQty,
        availableStock,
        totalPrice: itemTotal
      });
    }

    res.json({
      success: true,
      data: {
        items: validatedItems,
        subtotal,
        hasChanged,
        issues
      }
    });
  } catch (error) {
    console.error('Cart validate error:', error);
    res.status(500).json({
      success: false,
      message: 'কার্ট যাচাই করতে সমস্যা হয়েছে।'
    });
  }
};
