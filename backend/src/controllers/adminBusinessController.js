const { Coupon, Review, PageContent, ContactMessage } = require('../models');

// -------------------------------------------------------------
// 1. COUPONS & DISCOUNTS
// -------------------------------------------------------------
exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, data: coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const { code, discountType, discountValue, minimumOrderAmount, maxDiscountAmount, startDate, endDate, usageLimit } = req.body;
    if (!code || !discountType || discountValue === undefined) {
      return res.status(400).json({ success: false, message: 'কুপন কোড, ডিসকাউন্ট টাইপ ও মান আবশ্যক।' });
    }
    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minimumOrderAmount: Number(minimumOrderAmount) || 0,
      maxDiscountAmount: Number(maxDiscountAmount) || 0,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : null,
      usageLimit: Number(usageLimit) || 0
    });
    res.status(201).json({ success: true, data: coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'কুপন ডিলিট করা হয়েছে।' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 2. REVIEWS & RATINGS
// -------------------------------------------------------------
exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateReviewStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json({ success: true, data: review });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'রিভিউ মুছে ফেলা হয়েছে।' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 3. PAGES & POLICIES
// -------------------------------------------------------------
exports.getPages = async (req, res) => {
  try {
    const count = await PageContent.countDocuments();
    if (count === 0) {
      await PageContent.insertMany([
        {
          slug: 'about',
          titleBn: 'আমাদের সম্পর্কে',
          titleEn: 'About Us',
          contentBn: 'বস্ত্রবিলাস একটি প্রিমিয়াম ট্র্যাডিশনাল ক্লথিং ব্র্যান্ড।',
          contentEn: 'Bostrobilash is a premium traditional clothing brand.'
        },
        {
          slug: 'return-policy',
          titleBn: 'রিটার্ন ও রিফান্ড পলিসি',
          titleEn: 'Return & Refund Policy',
          contentBn: 'পণ্য পাওয়ার ৭ দিনের মধ্যে যেকোনো সমস্যা থাকলে রিটার্ন গ্রহণযোগ্য।',
          contentEn: 'Returns are accepted within 7 days of receiving the item.'
        },
        {
          slug: 'privacy-policy',
          titleBn: 'প্রাইভেসি পলিসি',
          titleEn: 'Privacy Policy',
          contentBn: 'গ্রাহকের তথ্যের গোপনীয়তা শতভাগ রক্ষা করা হয়।',
          contentEn: 'Customer privacy is strictly respected and protected.'
        },
        {
          slug: 'terms',
          titleBn: 'শর্তাবলী',
          titleEn: 'Terms and Conditions',
          contentBn: 'বস্ত্রবিলাসের সকল অর্ডার ক্যাশ অন ডেলিভারিতে সম্পন্ন হয়।',
          contentEn: 'All orders are processed with Cash on Delivery.'
        }
      ]);
    }
    const pages = await PageContent.find().sort({ createdAt: 1 });
    res.json({ success: true, data: pages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePage = async (req, res) => {
  try {
    const { slug } = req.params;
    const { titleBn, titleEn, contentBn, contentEn, metaTitle, metaDescription } = req.body;
    const page = await PageContent.findOneAndUpdate(
      { slug },
      { titleBn, titleEn, contentBn, contentEn, metaTitle, metaDescription },
      { new: true, upsert: true }
    );
    res.json({ success: true, data: page });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 4. CONTACT MESSAGES (From Contact Us Form)
// -------------------------------------------------------------
exports.getContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateContactMessageStatus = async (req, res) => {
  try {
    const { status, replyNotes } = req.body;
    const msg = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { ...(status && { status }), ...(replyNotes !== undefined && { replyNotes }) },
      { new: true }
    );
    res.json({ success: true, data: msg });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
