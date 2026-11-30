const { Category, Product } = require('../models');

// Helper to generate slug from Bengali or English name
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * GET /api/v1/admin/categories
 * List all categories with product counts and parent details
 */
exports.getCategories = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { slug: { $regex: search.trim(), $options: 'i' } }
      ];
    }

    const categories = await Category.find(filter)
      .populate('parentId', 'name slug')
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    // Attach product counts for each category
    const categoryIds = categories.map((c) => c._id);
    const productCounts = await Product.aggregate([
      { $match: { categoryId: { $in: categoryIds } } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    productCounts.forEach((pc) => {
      countMap[pc._id.toString()] = pc.count;
    });

    const result = categories.map((cat) => ({
      ...cat,
      productCount: countMap[cat._id.toString()] || 0
    }));

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/categories
 * Create a new category
 */
exports.createCategory = async (req, res, next) => {
  try {
    const { name, nameEn, slug, description, descriptionEn, image, parentId, sortOrder, isActive } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'ক্যাটাগরির নাম আবশ্যক।' });
    }

    let finalSlug = slug ? generateSlug(slug) : generateSlug(name);
    if (!finalSlug) finalSlug = `cat-${Date.now()}`;

    // Ensure unique slug
    const existingSlug = await Category.findOne({ slug: finalSlug });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    let validParentId = null;
    if (parentId && parentId.trim()) {
      const parentCat = await Category.findById(parentId);
      if (!parentCat) {
        return res.status(400).json({ success: false, message: 'নির্বাচিত মূল ক্যাটাগরিটি খুঁজে পাওয়া যায়নি।' });
      }
      validParentId = parentCat._id;
    }

    const category = await Category.create({
      name: name.trim(),
      nameEn: typeof nameEn === 'string' ? nameEn.trim() : '',
      slug: finalSlug,
      description: typeof description === 'string' ? description.trim() : '',
      descriptionEn: typeof descriptionEn === 'string' ? descriptionEn.trim() : '',
      image: typeof image === 'string' ? image.trim() : '',
      parentId: validParentId,
      sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
      isActive: typeof isActive === 'boolean' ? isActive : true
    });

    return res.status(201).json({
      success: true,
      message: 'ক্যাটাগরি সফলভাবে তৈরি হয়েছে।',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/admin/categories/:id
 * Update category with circular reference guard
 */
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, nameEn, slug, description, descriptionEn, image, parentId, sortOrder, isActive } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'ক্যাটাগরিটি খুঁজে পাওয়া যায়নি।' });
    }

    const updates = {};

    if (name && typeof name === 'string') {
      updates.name = name.trim();
    }

    if (slug && typeof slug === 'string') {
      const newSlug = generateSlug(slug);
      const duplicate = await Category.findOne({ slug: newSlug, _id: { $ne: id } });
      if (duplicate) {
        return res.status(400).json({ success: false, message: 'এই স্লাগটি ইতিমধ্যে অন্য ক্যাটাগরিতে ব্যবহৃত হয়েছে।' });
      }
      updates.slug = newSlug;
    }

    if (description !== undefined) updates.description = description ? description.trim() : '';
    if (descriptionEn !== undefined) updates.descriptionEn = descriptionEn ? descriptionEn.trim() : '';
    if (nameEn !== undefined) updates.nameEn = nameEn ? nameEn.trim() : '';
    if (image !== undefined) updates.image = image ? image.trim() : '';
    if (sortOrder !== undefined && typeof sortOrder === 'number') updates.sortOrder = sortOrder;
    if (isActive !== undefined && typeof isActive === 'boolean') updates.isActive = isActive;

    // Validate parentId & circular reference check
    if (parentId !== undefined) {
      if (!parentId || parentId === '' || parentId === null) {
        updates.parentId = null;
      } else {
        if (parentId.toString() === id.toString()) {
          return res.status(400).json({ success: false, message: 'একটি ক্যাটাগরি নিজেই নিজের মূল ক্যাটাগরি হতে পারে না।' });
        }

        // Check if chosen parent is a descendant of current category
        let currentParent = await Category.findById(parentId);
        while (currentParent && currentParent.parentId) {
          if (currentParent.parentId.toString() === id.toString()) {
            return res.status(400).json({ success: false, message: 'সাব-ক্যাটাগরিকে প্যারেন্ট ক্যাটাগরি হিসেবে নির্ধারণ করা যাবে না।' });
          }
          currentParent = await Category.findById(currentParent.parentId);
        }

        updates.parentId = parentId;
      }
    }

    const updated = await Category.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });

    return res.status(200).json({
      success: true,
      message: 'ক্যাটাগরি সফলভাবে হালনাগাদ করা হয়েছে।',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/admin/categories/:id
 * Safe delete category (rejects if it contains products or child categories)
 */
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'ক্যাটাগরিটি খুঁজে পাওয়া যায়নি।' });
    }

    // 1. Check if child categories exist
    const hasChildren = await Category.exists({ parentId: id });
    if (hasChildren) {
      return res.status(400).json({
        success: false,
        message: 'এই ক্যাটাগরির অধীনে সাব-ক্যাটাগরি রয়েছে। প্রথমে সাব-ক্যাটাগরিগুলো মুছে ফেলুন বা পরিবর্তন করুন।'
      });
    }

    // 2. Check if products exist in this category
    const hasProducts = await Product.exists({ categoryId: id });
    if (hasProducts) {
      return res.status(400).json({
        success: false,
        message: 'এই ক্যাটাগরিতে পণ্য সংরক্ষিত রয়েছে। ক্যাটাগরিটি মুছে ফেলার পূর্বে পণ্যগুলোকে অন্য ক্যাটাগরিতে স্থানান্তর করুন।'
      });
    }

    await Category.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'ক্যাটাগরি সফলভাবে মুছে ফেলা হয়েছে।'
    });
  } catch (error) {
    next(error);
  }
};
