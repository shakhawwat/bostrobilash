const { Banner } = require('../models');

// Safe URL validator to reject javascript: or data: schemes
const isSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('javascript:') || trimmed.startsWith('data:') || trimmed.startsWith('vbscript:')) {
    return false;
  }
  return true;
};

/**
 * GET /api/v1/admin/banners
 * List all banners (both active and inactive)
 */
exports.getBanners = async (req, res, next) => {
  try {
    const banners = await Banner.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: banners
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/banners
 * Create a new banner
 */
exports.createBanner = async (req, res, next) => {
  try {
    const { title, titleEn, subtitle, subtitleEn, image, imageEn, mobileImage, mobileImageEn, buttonText, buttonTextEn, targetUrl, sortOrder, isActive } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, message: 'ব্যানারের শিরোনাম আবশ্যক।' });
    }

    if (!image || typeof image !== 'string' || !image.trim()) {
      return res.status(400).json({ success: false, message: 'ব্যানারের ছবি আবশ্যক।' });
    }

    if (targetUrl && !isSafeUrl(targetUrl)) {
      return res.status(400).json({ success: false, message: 'অনিরাপদ ইউআরএল লিংক গ্রহণযোগ্য নয়।' });
    }

    const banner = await Banner.create({
      title: title.trim(),
      titleEn: typeof titleEn === 'string' ? titleEn.trim() : '',
      subtitle: typeof subtitle === 'string' ? subtitle.trim() : '',
      subtitleEn: typeof subtitleEn === 'string' ? subtitleEn.trim() : '',
      image: image.trim(),
      imageEn: typeof imageEn === 'string' ? imageEn.trim() : '',
      mobileImage: typeof mobileImage === 'string' ? mobileImage.trim() : '',
      mobileImageEn: typeof mobileImageEn === 'string' ? mobileImageEn.trim() : '',
      buttonText: typeof buttonText === 'string' ? buttonText.trim() : 'কালেকশন দেখুন',
      buttonTextEn: typeof buttonTextEn === 'string' ? buttonTextEn.trim() : 'Explore Collection',
      targetUrl: typeof targetUrl === 'string' && targetUrl.trim() ? targetUrl.trim() : '/shop',
      sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
      isActive: typeof isActive === 'boolean' ? isActive : true
    });

    return res.status(201).json({
      success: true,
      message: 'ব্যানার সফলভাবে তৈরি হয়েছে।',
      data: banner
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/admin/banners/:id
 * Update banner
 */
exports.updateBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, titleEn, subtitle, subtitleEn, image, imageEn, mobileImage, mobileImageEn, buttonText, buttonTextEn, targetUrl, sortOrder, isActive } = req.body;

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'ব্যানারটি খুঁজে পাওয়া যায়নি।' });
    }

    const updates = {};
    if (title && typeof title === 'string') updates.title = title.trim();
    if (titleEn !== undefined) updates.titleEn = typeof titleEn === 'string' ? titleEn.trim() : '';
    if (subtitle !== undefined) updates.subtitle = subtitle ? subtitle.trim() : '';
    if (subtitleEn !== undefined) updates.subtitleEn = typeof subtitleEn === 'string' ? subtitleEn.trim() : '';
    if (image && typeof image === 'string') updates.image = image.trim();
    if (imageEn !== undefined) updates.imageEn = typeof imageEn === 'string' ? imageEn.trim() : '';
    if (mobileImage !== undefined) updates.mobileImage = mobileImage ? mobileImage.trim() : '';
    if (mobileImageEn !== undefined) updates.mobileImageEn = typeof mobileImageEn === 'string' ? mobileImageEn.trim() : '';
    if (buttonText !== undefined) updates.buttonText = buttonText ? buttonText.trim() : '';
    if (buttonTextEn !== undefined) updates.buttonTextEn = typeof buttonTextEn === 'string' ? buttonTextEn.trim() : '';

    if (targetUrl !== undefined) {
      if (!isSafeUrl(targetUrl)) {
        return res.status(400).json({ success: false, message: 'অনিরাপদ ইউআরএল লিংক গ্রহণযোগ্য নয়।' });
      }
      updates.targetUrl = targetUrl ? targetUrl.trim() : '/shop';
    }

    if (sortOrder !== undefined && typeof sortOrder === 'number') updates.sortOrder = sortOrder;
    if (isActive !== undefined && typeof isActive === 'boolean') updates.isActive = isActive;

    const updated = await Banner.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });

    return res.status(200).json({
      success: true,
      message: 'ব্যানার সফলভাবে হালনাগাদ করা হয়েছে।',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/admin/banners/:id
 * Delete a banner
 */
exports.deleteBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const banner = await Banner.findByIdAndDelete(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'ব্যানারটি খুঁজে পাওয়া যায়নি।' });
    }

    return res.status(200).json({
      success: true,
      message: 'ব্যানার সফলভাবে মুছে ফেলা হয়েছে।'
    });
  } catch (error) {
    next(error);
  }
};
