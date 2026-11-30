const { Settings } = require('../models');

/**
 * Public Settings API
 * GET /api/v1/settings/public
 */
exports.getPublicSettings = async (req, res, next) => {
  try {
    const settings = await Settings.findOne({ isSingleton: true })
      .select('storeName tagline currency locale timezone logo contactEmail contactPhone address socialLinks cashOnDeliveryEnabled maintenanceMode')
      .lean();

    return res.status(200).json({
      success: true,
      data: settings || {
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
    });
  } catch (error) {
    next(error);
  }
};
