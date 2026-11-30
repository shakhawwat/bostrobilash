const { Banner } = require('../models');

/**
 * Public Banners API
 * GET /api/v1/banners
 */
exports.getBanners = async (req, res, next) => {
  try {
    const banners = await Banner.find({ isActive: true })
      .select('-__v')
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: banners
    });
  } catch (error) {
    next(error);
  }
};
