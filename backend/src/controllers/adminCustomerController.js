const Order = require('../models/Order');

/**
 * GET /api/v1/admin/customers
 * Group guest orders by customer phone number
 */
exports.getCustomers = async (req, res) => {
  try {
    const { page = 1, limit = 15, search = '' } = req.query;

    const matchStage = {};
    if (search && search.trim()) {
      const s = search.trim();
      matchStage.$or = [
        { customerPhone: { $regex: s, $options: 'i' } },
        { customerName: { $regex: s, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const pipeline = [
      ...(Object.keys(matchStage).length ? [{ $match: matchStage }] : []),
      {
        $group: {
          _id: '$customerPhone',
          customerName: { $last: '$customerName' },
          customerPhone: { $first: '$customerPhone' },
          totalOrders: { $sum: 1 },
          completedOrders: {
            $sum: { $cond: [{ $in: ['$orderStatus', ['delivered', 'completed']] }, 1, 0] }
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'cancelled'] }, 1, 0] }
          },
          totalCompletedSpend: {
            $sum: {
              $cond: [{ $in: ['$orderStatus', ['delivered', 'completed']] }, '$totalAmount', 0]
            }
          },
          outstandingAmount: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ['$orderStatus', 'cancelled'] }, { $gt: [{ $ifNull: ['$outstandingAmount', 0] }, 0] }] },
                '$outstandingAmount',
                {
                  $cond: [
                    { $and: [{ $ne: ['$orderStatus', 'cancelled'] }, { $eq: ['$paymentStatus', 'unpaid'] }] },
                    '$totalAmount',
                    0
                  ]
                }
              ]
            }
          },
          lastOrderDate: { $max: '$createdAt' }
        }
      },
      { $sort: { lastOrderDate: -1 } }
    ];

    const allAggregated = await Order.aggregate(pipeline);
    const total = allAggregated.length;
    const paginated = allAggregated.slice(skip, skip + limitNum);

    return res.json({
      success: true,
      data: {
        customers: paginated,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    console.error('getCustomers error:', error);
    return res.status(500).json({ success: false, message: 'গ্রাহক তালিকা লোড করতে সমস্যা হয়েছে।' });
  }
};

/**
 * GET /api/v1/admin/customers/:phone/orders
 * Get order history for a customer phone number
 */
exports.getCustomerOrders = async (req, res) => {
  try {
    const { phone } = req.params;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'ফোন নম্বর আবশ্যক।' });
    }

    const orders = await Order.find({ customerPhone: phone })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    console.error('getCustomerOrders error:', error);
    return res.status(500).json({ success: false, message: 'গ্রাহকের অর্ডার লোড করতে সমস্যা হয়েছে।' });
  }
};
