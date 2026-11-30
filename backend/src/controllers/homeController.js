const { Banner, Category, Product, Settings } = require('../models');

/**
 * Aggregated Public Homepage API
 * GET /api/v1/home
 */
exports.getHomeData = async (req, res, next) => {
  try {
    const [banners, categories, newArrivals, featured, discounted, settings] = await Promise.all([
      // 1. Active Banners
      Banner.find({ isActive: true })
        .select('-__v')
        .sort({ sortOrder: 1, createdAt: -1 })
        .limit(5)
        .lean(),

      // 2. Active Categories
      Category.find({ isActive: true })
        .select('-__v')
        .sort({ sortOrder: 1, name: 1 })
        .limit(12)
        .lean(),

      // 3. New Arrivals (active, newest first)
      Product.find({ status: 'active' })
        .select('-purchaseCost -__v')
        .populate('categoryId', 'name nameEn slug')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),

      // 4. Featured Products
      Product.find({ status: 'active', featured: true })
        .select('-purchaseCost -__v')
        .populate('categoryId', 'name nameEn slug')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),

      // 5. Discounted Products (salePrice < regularPrice)
      Product.find({
        status: 'active',
        salePrice: { $ne: null },
        $expr: { $lt: ['$salePrice', '$regularPrice'] }
      })
        .select('-purchaseCost -__v')
        .populate('categoryId', 'name nameEn slug')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),

      // 6. Public Settings
      Settings.findOne({ isSingleton: true })
        .select('storeName tagline currency locale timezone logo contactEmail contactPhone address socialLinks cashOnDeliveryEnabled maintenanceMode')
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      data: {
        banners,
        categories,
        newArrivals,
        featured,
        discounted,
        settings: settings || {
          storeName: 'বস্ত্রবিলাস',
          tagline: 'আভিজাত্যের প্রতিটি বুনন',
          currency: 'BDT',
          locale: 'bn-BD',
          timezone: 'Asia/Dhaka',
          logo: '/brand/logo.png',
          contactPhone: '+8801791819719',
          contactEmail: 'hello@bostrobilash.online',
          cashOnDeliveryEnabled: true,
          maintenanceMode: false
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
