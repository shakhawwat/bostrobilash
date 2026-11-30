const { Settings } = require('../models');

/**
 * Get Store Settings for Admin Management
 * GET /api/v1/admin/settings
 */
exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne({ isSingleton: true }).lean();

    if (!settings) {
      settings = await Settings.create({
        storeName: 'বস্ত্রবিলাস',
        tagline: 'আভিজাত্যের প্রতিটি বুনন',
        currency: 'BDT',
        locale: 'bn-BD',
        timezone: 'Asia/Dhaka',
        logo: '/brand/logo.png',
        cashOnDeliveryEnabled: true,
        maintenanceMode: false,
        isSingleton: true
      });
      settings = settings.toObject();
    }

    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Store Settings
 * PATCH /api/v1/admin/settings
 */
exports.updateSettings = async (req, res, next) => {
  try {
    const {
      storeName,
      tagline,
      contactEmail,
      contactPhone,
      address,
      socialLinks,
      cashOnDeliveryEnabled
    } = req.body;

    const updateFields = {};

    // Explicit field allowlist to prevent mass assignment
    if (typeof storeName === 'string') {
      const trimmed = storeName.trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: 'প্রতিষ্ঠানের নাম ফাঁকা রাখা যাবে না।' });
      }
      updateFields.storeName = trimmed;
    }

    if (typeof tagline === 'string') {
      updateFields.tagline = tagline.trim();
    }

    if (typeof contactEmail === 'string') {
      const trimmed = contactEmail.trim();
      if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return res.status(400).json({ success: false, message: 'সঠিক ইমেইল ঠিকানা প্রদান করুন।' });
      }
      updateFields.contactEmail = trimmed;
    }

    if (typeof contactPhone === 'string') {
      updateFields.contactPhone = contactPhone.trim();
    }

    if (typeof address === 'string') {
      updateFields.address = address.trim();
    }

    if (typeof cashOnDeliveryEnabled === 'boolean') {
      updateFields.cashOnDeliveryEnabled = cashOnDeliveryEnabled;
    }

    if (socialLinks && typeof socialLinks === 'object') {
      updateFields.socialLinks = {
        facebook: typeof socialLinks.facebook === 'string' ? socialLinks.facebook.trim() : '',
        instagram: typeof socialLinks.instagram === 'string' ? socialLinks.instagram.trim() : '',
        youtube: typeof socialLinks.youtube === 'string' ? socialLinks.youtube.trim() : '',
        whatsapp: typeof socialLinks.whatsapp === 'string' ? socialLinks.whatsapp.trim() : ''
      };
    }

    // Never enable maintenance mode until behavior is fully implemented
    updateFields.maintenanceMode = false;

    const updated = await Settings.findOneAndUpdate(
      { isSingleton: true },
      { $set: updateFields },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    return res.status(200).json({
      success: true,
      message: 'সেটিংস সফলভাবে সংরক্ষিত হয়েছে।',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};
