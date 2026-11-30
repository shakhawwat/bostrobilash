const Order = require('../models/Order');
const { generateOrderMemoHtml } = require('../utils/memoGenerator');

const cleanBDPhone = (phone) => {
  if (!phone) return '';
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  let normalized = phone.toString().replace(/[০-৯]/g, (w) => banglaDigits.indexOf(w)).replace(/[\s-]/g, '');
  if (normalized.startsWith('+88')) normalized = normalized.slice(3);
  else if (normalized.startsWith('88')) normalized = normalized.slice(2);
  return normalized;
};

/**
 * Public/Customer Order Memo Access
 * GET /api/v1/orders/:orderNumber/memo
 * Secured via query accessToken OR phone verification
 */
exports.getCustomerOrderMemo = async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const { token, phone } = req.query;

    if (!orderNumber) {
      return res.status(400).send('অর্ডার নম্বর আবশ্যক।');
    }

    const query = { orderNumber: orderNumber.toUpperCase().trim() };

    // Security check: requires token OR verified customer phone
    if (token) {
      query.accessToken = token.trim();
    } else if (phone) {
      query.customerPhone = cleanBDPhone(phone);
    } else {
      return res.status(401).send('অননুমোদিত অনুরোধ। সঠিক অ্যাক্সেস টোকেন বা মোবাইল নম্বর প্রদান করুন।');
    }

    const order = await Order.findOne(query).lean();
    if (!order) {
      return res.status(404).send('অর্ডার মেমো পাওয়া যায়নি।');
    }

    const memoLang = req.query.lang === 'en' ? 'en' : 'bn';
    const html = await generateOrderMemoHtml(order, memoLang);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    if (req.query.download === 'true' || req.query.download === '1') {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Bostrobilash-Memo-${order.memoNumber || order.orderNumber}.html"`
      );
    }
    return res.status(200).send(html);
  } catch (error) {
    console.error('getCustomerOrderMemo error:', error);
    return res.status(500).send('মেমো লোড করতে সমস্যা হয়েছে।');
  }
};
