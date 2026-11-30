const models = require('../models');
const { Settings } = models;
const { seedDefaultRoles } = require('../utils/rbacSeed');

let isInitialized = false;

/**
 * Initializes database indexes and ensures idempotent singleton store settings.
 * Optimized for production: skips redundant index creation and executes safely.
 */
const initDatabase = async () => {
  if (isInitialized) return { status: 'already_initialized' };

  try {
    const isProd = process.env.NODE_ENV === 'production';

    // In development or when explicitly requested, ensure indexes
    if (!isProd && process.env.AUTO_INIT_INDEXES === 'true') {
      for (const [modelName, model] of Object.entries(models)) {
        if (model && typeof model.init === 'function') {
          await model.init();
        }
      }
    }

    // Ensure singleton store settings exist idempotently
    let settings = await Settings.findOne({ isSingleton: true }).lean();
    if (!settings) {
      await Settings.create({
        storeName: 'বস্ত্রবিলাস',
        tagline: 'আভিজাত্যের প্রতিটি বুনন',
        currency: 'BDT',
        locale: 'bn-BD',
        timezone: 'Asia/Dhaka',
        logo: '/brand/logo.png',
        contactPhone: '+8801791819719',
        contactEmail: 'hello@bostrobilash.online',
        socialLinks: {
          facebook: 'https://www.facebook.com/bostrobilaash',
          instagram: 'https://www.instagram.com/bostrobilaash/',
          tiktok: 'https://www.tiktok.com/@bostrobilaash',
          threads: 'https://www.threads.com/@bostrobilaash',
          whatsapp: 'https://wa.me/8801791819719'
        },
        cashOnDeliveryEnabled: true,
        maintenanceMode: false,
        isSingleton: true
      });
      console.log('Default store settings initialized');
    }

    // Seed default RBAC roles and link existing admins idempotently
    await seedDefaultRoles();

    isInitialized = true;
    return { status: 'initialized' };
  } catch (err) {
    console.warn('Database post-connect initialization notice:', err.message);
    return { status: 'partial', error: err.message };
  }
};

module.exports = {
  initDatabase
};
