const { Category, Product } = require('../models');

/**
 * Public Categories Listing API
 * GET /api/v1/categories
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select('-__v')
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Aggregate real product counts for active products only
    const counts = await Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    let totalCount = 0;
    counts.forEach((c) => {
      if (c._id) {
        countMap[c._id.toString()] = c.count;
        totalCount += c.count;
      }
    });

    const data = categories.map((cat) => ({
      ...cat,
      productCount: countMap[cat._id.toString()] || 0
    }));

    return res.status(200).json({
      success: true,
      totalCount,
      data
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public Category Details API
 * GET /api/v1/categories/:slug
 */
exports.getCategoryBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!slug) {
      return res.status(400).json({ success: false, message: 'ক্যাটাগরি স্লাগ আবশ্যক' });
    }

    const category = await Category.findOne({
      slug: String(slug).toLowerCase().trim(),
      isActive: true
    })
      .select('-__v')
      .lean();

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'ক্যাটাগরিটি পাওয়া যায়নি'
      });
    }

    const productCount = await Product.countDocuments({
      categoryId: category._id,
      status: 'active'
    });

    return res.status(200).json({
      success: true,
      data: {
        ...category,
        productCount
      }
    });
  } catch (error) {
    next(error);
  }
};
