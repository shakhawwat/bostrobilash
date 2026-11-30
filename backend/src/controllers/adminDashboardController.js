const {
  Product,
  ProductVariant,
  Category,
  Banner,
  Order,
  FinancialAccount,
  Purchase,
  Expense,
  Supplier,
  ChatConversation
} = require('../models');
const { checkUserPermission } = require('../middleware/authMiddleware');

/**
 * Get Real Database Statistics for Admin Dashboard
 * GET /api/v1/admin/dashboard
 */
exports.getDashboardStats = async (req, res, next) => {
  try {
    // Current date range in Asia/Dhaka (UTC+6)
    const now = new Date();
    // Dhaka offset is +6 hours
    const dhakaOffsetMs = 6 * 60 * 60 * 1000;
    const dhakaNow = new Date(now.getTime() + dhakaOffsetMs);
    const startOfTodayDhaka = new Date(Date.UTC(dhakaNow.getUTCFullYear(), dhakaNow.getUTCMonth(), dhakaNow.getUTCDate(), 0, 0, 0, 0) - dhakaOffsetMs);

    // Parallel queries across MongoDB collections
    const [
      totalProducts,
      activeProducts,
      draftProducts,
      totalCategories,
      totalVariants,
      outOfStockVariants,
      lowStockVariants,
      activeBanners,
      recentProducts,
      lowStockList,
      // Order & Customer Analytics
      totalOrders,
      todayOrders,
      pendingOrders,
      confirmedOrders,
      completedOrders,
      cancelledOrders,
      completedSalesAgg,
      outstandingCodAgg,
      collectedCodAgg,
      deliveryChargesAgg,
      courierExpensesAgg,
      distinctCustomerPhones,
      recentOrders,
      // Financial and accounting summaries
      accounts,
      purchasesAgg,
      expensesAgg,
      suppliersAgg,
      unreadChatCount
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: 'active' }),
      Product.countDocuments({ status: 'draft' }),
      Category.countDocuments(),
      ProductVariant.countDocuments(),
      ProductVariant.countDocuments({ stock: { $lte: 0 } }),
      ProductVariant.countDocuments({ stock: { $lte: 5 } }),
      Banner.countDocuments({ isActive: true }),
      Product.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('categoryId', 'name slug')
        .select('name slug sku categoryId price regularPrice purchaseCost images status createdAt')
        .lean(),
      ProductVariant.find({ stock: { $lte: 5 } })
        .populate('productId', 'name slug sku images')
        .select('productId sku size color stock price isActive')
        .limit(10)
        .lean(),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfTodayDhaka } }),
      Order.countDocuments({ orderStatus: 'pending' }),
      Order.countDocuments({ orderStatus: 'confirmed' }),
      Order.countDocuments({ orderStatus: { $in: ['delivered', 'completed'] } }),
      Order.countDocuments({ orderStatus: 'cancelled' }),
      // Completed order sales value (delivered/completed orders only, excluding cancelled)
      Order.aggregate([
        { $match: { orderStatus: { $in: ['delivered', 'completed'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' }, subtotal: { $sum: '$subtotal' }, discount: { $sum: '$discount' } } }
      ]),
      // Outstanding COD payments (unpaid orders not cancelled)
      Order.aggregate([
        { $match: { paymentStatus: { $in: ['unpaid', 'partially_paid'] }, orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$outstandingAmount', '$totalAmount'] } } } }
      ]),
      // Collected COD payments
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$paidAmount', { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] }] } } } }
      ]),
      // Total delivery charges in non-cancelled orders
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$deliveryCharge' } } }
      ]),
      // Total courier expenses recorded
      Order.aggregate([
        { $group: { _id: null, total: { $sum: { $ifNull: ['$courier.shippingCost', 0] } } } }
      ]),
      // Total customers (distinct phone numbers)
      Order.distinct('customerPhone'),
      // Recent orders list
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('orderNumber invoiceNumber customerName customerPhone totalAmount orderStatus paymentStatus createdAt')
        .lean(),
      // Financial Accounts
      FinancialAccount.find().lean(),
      // Purchases aggregation
      Purchase.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, totalAmount: { $sum: '$totalAmount' }, paidAmount: { $sum: '$paidAmount' }, dueAmount: { $sum: '$dueAmount' } } }
      ]),
      // Expenses aggregation
      Expense.aggregate([
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
      ]),
      // Suppliers payable
      Supplier.aggregate([
        { $group: { _id: null, totalDue: { $sum: '$balanceDue' } } }
      ]),
      // Unread messages
      ChatConversation.countDocuments({ status: 'waiting' })
    ]);

    const totalSalesPoisha = completedSalesAgg[0]?.total || 0;
    const netSalesPoisha = Math.max(0, (completedSalesAgg[0]?.subtotal || 0) - (completedSalesAgg[0]?.discount || 0));
    const outstandingCodPoisha = outstandingCodAgg[0]?.total || 0;
    const collectedCodPoisha = collectedCodAgg[0]?.total || 0;
    const totalDeliveryChargesPoisha = deliveryChargesAgg[0]?.total || 0;
    const totalCourierExpensesPoisha = courierExpensesAgg[0]?.total || 0;
    const totalCustomers = distinctCustomerPhones.length;

    // Financial calculations
    let totalCashBalance = 0;
    accounts.forEach((a) => {
      if (a.type !== 'courier_receivable') {
        totalCashBalance += (a.balance || 0);
      }
    });

    const totalPurchasesPoisha = purchasesAgg[0]?.totalAmount || 0;
    const totalExpensesPoisha = expensesAgg[0]?.totalAmount || 0;
    const totalSupplierPayablePoisha = suppliersAgg[0]?.totalDue || 0;

    // Estimate COGS on completed orders
    const completedOrdersList = await Order.find({ orderStatus: { $in: ['delivered', 'completed'] } }).select('items').lean();
    let totalCOGS = 0;
    completedOrdersList.forEach((o) => {
      if (o.items && o.items.length > 0) {
        o.items.forEach((item) => {
          const cost = item.purchaseCost !== undefined && item.purchaseCost !== null ? item.purchaseCost : Math.round((item.unitPrice || 0) * 0.55);
          totalCOGS += cost * (item.quantity || 1);
        });
      }
    });

    const grossProfitPoisha = Math.max(0, netSalesPoisha - totalCOGS);
    const netProfitPoisha = grossProfitPoisha - totalExpensesPoisha;

    // Inventory value calculation
    const allActiveProducts = await Product.find({ status: 'active' }).select('stock purchaseCost regularPrice').lean();
    let totalInventoryValuePoisha = 0;
    allActiveProducts.forEach((p) => {
      const stock = p.stock || 0;
      const cost = p.purchaseCost || (p.regularPrice ? Math.round(p.regularPrice * 0.55) : 0);
      totalInventoryValuePoisha += stock * cost;
    });

    const canReadProfit = checkUserPermission(req, 'finance.profit.read');
    const canReadBalance = checkUserPermission(req, 'finance.balance.read');
    const canReadIncome = checkUserPermission(req, 'finance.income.read') || checkUserPermission(req, 'orders.view');
    const canReadInventoryCost = checkUserPermission(req, 'inventory.cost.read');

    return res.status(200).json({
      success: true,
      data: {
        inventoryStats: {
          totalProducts,
          activeProducts,
          draftProducts,
          totalCategories,
          totalVariants,
          outOfStockVariants,
          lowStockVariants,
          activeBanners
        },
        businessOverview: {
          totalOrders: { available: true, count: totalOrders },
          todayOrders: { available: true, count: todayOrders },
          pendingOrders: { available: true, count: pendingOrders },
          confirmedOrders: { available: true, count: confirmedOrders },
          completedOrders: { available: true, count: completedOrders },
          cancelledOrders: { available: true, count: cancelledOrders },
          totalCustomers: { available: true, count: totalCustomers },
          totalSales: { available: canReadIncome, amountPoisha: canReadIncome ? totalSalesPoisha : null },
          totalPurchases: { available: canReadInventoryCost, amountPoisha: canReadInventoryCost ? totalPurchasesPoisha : null },
          totalExpenses: { available: canReadProfit, amountPoisha: canReadProfit ? totalExpensesPoisha : null },
          grossProfit: { available: canReadProfit, amountPoisha: canReadProfit ? grossProfitPoisha : null },
          netProfit: { available: canReadProfit, amountPoisha: canReadProfit ? netProfitPoisha : null },
          cashBalance: { available: canReadBalance, amountPoisha: canReadBalance ? totalCashBalance : null },
          inventoryValue: { available: canReadInventoryCost, amountPoisha: canReadInventoryCost ? totalInventoryValuePoisha : null },
          supplierPayable: { available: canReadBalance, amountPoisha: canReadBalance ? totalSupplierPayablePoisha : null },
          unreadMessages: { available: true, count: unreadChatCount },
          outstandingCod: { available: canReadBalance || canReadIncome, amountPoisha: (canReadBalance || canReadIncome) ? outstandingCodPoisha : null },
          collectedCod: { available: canReadBalance || canReadIncome, amountPoisha: (canReadBalance || canReadIncome) ? collectedCodPoisha : null },
          totalDeliveryCharges: { available: canReadIncome, amountPoisha: canReadIncome ? totalDeliveryChargesPoisha : null },
          courierExpenses: { available: canReadProfit, amountPoisha: canReadProfit ? totalCourierExpensesPoisha : null }
        },
        recentProducts: recentProducts.map((p) => ({
          _id: p._id,
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          categoryName: p.categoryId?.name || 'ক্যাটাগরিহীন',
          price: p.price,
          regularPrice: p.regularPrice,
          image: p.images && p.images.length > 0 ? p.images[0] : null,
          isActive: p.status === 'active',
          status: p.status,
          createdAt: p.createdAt
        })),
        lowStockItems: lowStockList.map((v) => ({
          _id: v._id,
          productName: v.productId?.name || 'পণ্য',
          productSku: v.productId?.sku || v.sku,
          variantSku: v.sku,
          size: v.size,
          color: v.color?.name || '',
          stock: v.stock,
          image: v.productId?.images && v.productId.images.length > 0 ? v.productId.images[0] : null,
          isActive: v.isActive
        })),
        recentOrders: {
          available: true,
          items: recentOrders.map((o) => ({
            _id: o._id,
            orderNumber: o.orderNumber,
            customerName: o.customerName,
            customerPhone: o.customerPhone,
            totalAmount: o.totalAmount,
            orderStatus: o.orderStatus,
            paymentStatus: o.paymentStatus,
            createdAt: o.createdAt
          }))
        },
        salesReport: {
          available: true,
          totalCompletedSales: totalSalesPoisha,
          outstandingCodPayments: outstandingCodPoisha
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
