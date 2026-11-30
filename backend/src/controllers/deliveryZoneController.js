const DeliveryZone = require('../models/DeliveryZone');

// Public: Get Active Delivery Zones
exports.getActiveDeliveryZones = async (req, res) => {
  try {
    const zones = await DeliveryZone.find({ isActive: true }).select('name code deliveryCharge estimatedDelivery coveredAreas');
    res.json({
      success: true,
      data: zones
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'ডেলিভারি জোন লোড করতে সমস্যা হয়েছে।'
    });
  }
};

// Admin: Get All Delivery Zones
exports.getAllDeliveryZones = async (req, res) => {
  try {
    const zones = await DeliveryZone.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      data: zones
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'ডেলিভারি জোন তালিকা লোড করতে সমস্যা হয়েছে।'
    });
  }
};

// Admin: Create Delivery Zone
exports.createDeliveryZone = async (req, res) => {
  try {
    const { name, code, deliveryCharge, estimatedDelivery, coveredAreas, isActive } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'জোনের নাম আবশ্যক।' });
    }
    if (!code || !code.trim()) {
      return res.status(400).json({ success: false, message: 'জোনের কোড আবশ্যক।' });
    }
    if (deliveryCharge === undefined || deliveryCharge === null || deliveryCharge < 0) {
      return res.status(400).json({ success: false, message: 'সঠিক ডেলিভারি চার্জ নির্ধারণ করুন।' });
    }

    const existingCode = await DeliveryZone.findOne({ code: code.toUpperCase().trim() });
    if (existingCode) {
      return res.status(400).json({ success: false, message: 'এই কোডের ডেলিভারি জোন ইতিমধ্যে বিদ্যমান।' });
    }

    const newZone = new DeliveryZone({
      name: name.trim(),
      code: code.toUpperCase().trim(),
      deliveryCharge: Math.round(Number(deliveryCharge)),
      estimatedDelivery: (estimatedDelivery || '').trim(),
      coveredAreas: (coveredAreas || '').trim(),
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });

    await newZone.save();
    return res.status(201).json({
      success: true,
      message: 'ডেলিভারি জোন সফলভাবে তৈরি হয়েছে।',
      data: newZone
    });
  } catch (error) {
    console.error('createDeliveryZone error:', error);
    return res.status(500).json({ success: false, message: 'ডেলিভারি জোন তৈরি করতে সমস্যা হয়েছে।' });
  }
};

// Admin: Update Delivery Zone
exports.updateDeliveryZone = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, deliveryCharge, estimatedDelivery, coveredAreas, isActive } = req.body;

    const zone = await DeliveryZone.findById(id);
    if (!zone) {
      return res.status(404).json({ success: false, message: 'ডেলিভারি জোন পাওয়া যায়নি।' });
    }

    if (name) zone.name = name.trim();
    if (code) {
      const codeUpper = code.toUpperCase().trim();
      const existing = await DeliveryZone.findOne({ code: codeUpper, _id: { $ne: id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'এই কোডের জোন ইতিমধ্যে বিদ্যমান।' });
      }
      zone.code = codeUpper;
    }
    if (deliveryCharge !== undefined && deliveryCharge !== null) {
      zone.deliveryCharge = Math.max(0, Math.round(Number(deliveryCharge)));
    }
    if (estimatedDelivery !== undefined) zone.estimatedDelivery = estimatedDelivery.trim();
    if (coveredAreas !== undefined) zone.coveredAreas = coveredAreas.trim();
    if (isActive !== undefined) zone.isActive = Boolean(isActive);

    await zone.save();
    return res.json({
      success: true,
      message: 'ডেলিভারি জোন সফলভাবে হালনাগাদ হয়েছে।',
      data: zone
    });
  } catch (error) {
    console.error('updateDeliveryZone error:', error);
    return res.status(500).json({ success: false, message: 'ডেলিভারি জোন আপডেট করতে সমস্যা হয়েছে।' });
  }
};

// Admin: Delete Delivery Zone
exports.deleteDeliveryZone = async (req, res) => {
  try {
    const { id } = req.params;
    const zone = await DeliveryZone.findById(id);
    if (!zone) {
      return res.status(404).json({ success: false, message: 'ডেলিভারি জোন পাওয়া যায়নি।' });
    }

    await DeliveryZone.findByIdAndDelete(id);
    return res.json({
      success: true,
      message: 'ডেলিভারি জোন সফলভাবে মুছে ফেলা হয়েছে।'
    });
  } catch (error) {
    console.error('deleteDeliveryZone error:', error);
    return res.status(500).json({ success: false, message: 'ডেলিভারি জোন মুছতে সমস্যা হয়েছে।' });
  }
};
