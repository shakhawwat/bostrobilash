const fs = require('fs');
const { validateMagicBytes } = require('../middleware/uploadMiddleware');

/**
 * Handle admin image uploads
 * POST /api/v1/admin/upload
 */
exports.handleUpload = async (req, res, next) => {
  try {
    const files = req.files || (req.file ? [req.file] : []);

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'কোনো ছবি আপলোড করা হয়নি।'
      });
    }

    const type = req.query.type || req.body.type || 'products';
    const uploadedUrls = [];

    for (const file of files) {
      const isValid = validateMagicBytes(file.path);
      if (!isValid) {
        // Remove unsafe/invalid file
        try { fs.unlinkSync(file.path); } catch {}
        return res.status(400).json({
          success: false,
          message: 'অনিরাপদ অথবা ত্রুটিযুক্ত ফাইলের গঠন শনাক্ত হয়েছে।'
        });
      }

      // Generate clean public relative path
      const relativePath = `/uploads/${type}/${file.filename}`;
      uploadedUrls.push(relativePath);
    }

    return res.status(200).json({
      success: true,
      message: 'ছবি সফলভাবে আপলোড হয়েছে।',
      url: uploadedUrls[0],
      urls: uploadedUrls
    });
  } catch (error) {
    next(error);
  }
};
