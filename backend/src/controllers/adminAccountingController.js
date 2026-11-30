const {
  Supplier,
  Purchase,
  FinancialAccount,
  JournalEntry,
  ExpenseCategory,
  Expense,
  CODSettlement,
  Order,
  Product,
  ProductVariant,
  InventoryMovement
} = require('../models');

/**
 * Initializer helper to ensure default chart of accounts and expense categories exist
 */
async function ensureDefaultAccounts() {
  const count = await FinancialAccount.countDocuments();
  if (count === 0) {
    await FinancialAccount.insertMany([
      { name: 'ক্যাশ ক্যাশিয়ার / ড্রয়ার (Main Cash)', type: 'cash', balance: 0, isDefault: true, isActive: true },
      { name: 'ব্যাংক হিসাব (Primary Business Bank)', type: 'bank', accountNumber: '2050123456789', bankName: 'Islami Bank Bangladesh', balance: 0, isDefault: false, isActive: true },
      { name: 'বিকাশ মার্চেন্ট (bKash Merchant)', type: 'bkash', accountNumber: '01791819719', balance: 0, isDefault: false, isActive: true },
      { name: 'নগদ মার্চেন্ট (Nagad Merchant)', type: 'nagad', accountNumber: '01791819719', balance: 0, isDefault: false, isActive: true },
      { name: 'কুরিয়ার সিওডি রিসিভেবল (Courier COD Receivable)', type: 'courier_receivable', balance: 0, isDefault: false, isActive: true }
    ]);
  }

  const expCatCount = await ExpenseCategory.countDocuments();
  if (expCatCount === 0) {
    await ExpenseCategory.insertMany([
      { name: 'কুরিয়ার সার্ভিস ফি (Courier Charge)', nameEn: 'Courier Charge', type: 'courier' },
      { name: 'প্যাকেজিং ও বক্স (Packaging & Bags)', nameEn: 'Packaging', type: 'packaging' },
      { name: 'বিজ্ঞাপন ও ফেসবুক বুস্টিং (Marketing & Ads)', nameEn: 'Marketing & Ads', type: 'marketing' },
      { name: 'দোকান / অফিস ভাড়া (Office / Store Rent)', nameEn: 'Rent', type: 'rent' },
      { name: 'কর্মচারী বেতন (Salaries)', nameEn: 'Salaries', type: 'salary' },
      { name: 'বিদ্যুৎ ও ইন্টারনেট (Utilities)', nameEn: 'Utilities', type: 'utility' },
      { name: 'অন্যান্য দৈনন্দিন খরচ (General Operations)', nameEn: 'General Operations', type: 'operating' }
    ]);
  }
}

// -------------------------------------------------------------
// 1. ACCOUNTS OVERVIEW & FINANCIAL KPI
// -------------------------------------------------------------
exports.getAccountsOverview = async (req, res) => {
  try {
    await ensureDefaultAccounts();

    // Accounts balances
    const accounts = await FinancialAccount.find().sort({ type: 1 });
    let totalCashAndBank = 0;
    let totalCourierReceivable = 0;

    accounts.forEach((acc) => {
      if (acc.type === 'courier_receivable') {
        totalCourierReceivable += acc.balance;
      } else {
        totalCashAndBank += acc.balance;
      }
    });

    // Delivered & completed orders calculation
    // Completed orders generate revenue and COGS
    const deliveredOrders = await Order.find({
      orderStatus: { $in: ['delivered', 'completed'] }
    });

    let grossSales = 0; // gross product price
    let totalDiscounts = 0;
    let netSales = 0;
    let totalDeliveryFeeCollected = 0; // from customers
    let totalCustomerPayable = 0;
    let totalCOGS = 0;

    for (const order of deliveredOrders) {
      const subtotal = order.subtotal || 0;
      const discount = order.discountAmount || 0;
      const netProduct = Math.max(0, subtotal - discount);
      const delivery = order.deliveryCharge || 0;
      const payable = order.totalAmount || (netProduct + delivery);

      grossSales += subtotal;
      totalDiscounts += discount;
      netSales += netProduct;
      totalDeliveryFeeCollected += delivery;
      totalCustomerPayable += payable;

      // Estimate / calculate COGS based on order items
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          const qty = item.quantity || 1;
          const cost = item.purchaseCost !== undefined ? item.purchaseCost : Math.round(item.unitPrice * 0.55);
          totalCOGS += cost * qty;
        }
      }
    }

    const grossProfit = Math.max(0, netSales - totalCOGS);

    // Expenses calculation
    const allExpenses = await Expense.find();
    let totalExpenses = 0;
    let courierOperatingExpenses = 0;
    let packagingExpenses = 0;
    let marketingExpenses = 0;
    let otherExpenses = 0;

    allExpenses.forEach((exp) => {
      totalExpenses += exp.amount;
      const cat = (exp.categoryName || '').toLowerCase();
      if (cat.includes('courier') || cat.includes('কুরিয়ার')) courierOperatingExpenses += exp.amount;
      else if (cat.includes('packag') || cat.includes('প্যাকেজিং')) packagingExpenses += exp.amount;
      else if (cat.includes('market') || cat.includes('ad') || cat.includes('বিজ্ঞাপন')) marketingExpenses += exp.amount;
      else otherExpenses += exp.amount;
    });

    const netProfit = grossProfit - totalExpenses;

    // Inventory Valuation (Total on-hand stock * average cost)
    const products = await Product.find({ isActive: true });
    let totalInventoryValue = 0;
    let totalStockUnits = 0;

    products.forEach((p) => {
      const stock = p.stock || 0;
      const cost = p.purchaseCost || (p.regularPrice ? Math.round(p.regularPrice * 0.55) : 0);
      totalStockUnits += stock;
      totalInventoryValue += stock * cost;
    });

    // Supplier Payables
    const suppliers = await Supplier.find();
    let totalSupplierDue = 0;
    suppliers.forEach((s) => {
      totalSupplierDue += (s.balanceDue || 0);
    });

    // Assets = Cash + Courier Receivable + Inventory Value
    const totalAssets = totalCashAndBank + totalCourierReceivable + totalInventoryValue;

    res.json({
      success: true,
      data: {
        totalCashAndBank,
        totalCourierReceivable,
        totalInventoryValue,
        totalStockUnits,
        totalSupplierDue,
        totalAssets,
        grossSales,
        totalDiscounts,
        netSales,
        totalDeliveryFeeCollected,
        totalCustomerPayable,
        totalCOGS,
        grossProfit,
        totalExpenses,
        expenseBreakdown: {
          courierOperatingExpenses,
          packagingExpenses,
          marketingExpenses,
          otherExpenses
        },
        netProfit,
        accounts
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 2. FINANCIAL ACCOUNTS CRUD & TRANSFERS
// -------------------------------------------------------------
exports.getFinancialAccounts = async (req, res) => {
  try {
    await ensureDefaultAccounts();
    const accounts = await FinancialAccount.find().sort({ createdAt: 1 });
    res.json({ success: true, data: accounts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createFinancialAccount = async (req, res) => {
  try {
    const { name, type, accountNumber, bankName, branch, balance } = req.body;
    if (!name || !type) {
      return res.status(400).json({ success: false, message: 'হিসাবের নাম ও ধরন আবশ্যক।' });
    }
    const acc = await FinancialAccount.create({
      name,
      type,
      accountNumber: accountNumber || '',
      bankName: bankName || '',
      branch: branch || '',
      balance: balance ? Number(balance) : 0
    });
    res.status(201).json({ success: true, data: acc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.transferFunds = async (req, res) => {
  try {
    const { fromAccountId, toAccountId, amount, notes } = req.body;
    const transferAmount = Number(amount);
    if (!fromAccountId || !toAccountId || !transferAmount || transferAmount <= 0) {
      return res.status(400).json({ success: false, message: 'সঠিক প্রেরক, প্রাপক এবং স্থানান্তরের পরিমাণ প্রদান করুন।' });
    }

    const fromAcc = await FinancialAccount.findById(fromAccountId);
    const toAcc = await FinancialAccount.findById(toAccountId);
    if (!fromAcc || !toAcc) {
      return res.status(404).json({ success: false, message: 'প্রদত্ত একাউন্ট পাওয়া যায়নি।' });
    }

    fromAcc.balance -= transferAmount;
    toAcc.balance += transferAmount;
    await fromAcc.save();
    await toAcc.save();

    // Create Journal Entry
    const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
    await JournalEntry.create({
      entryNumber,
      referenceType: 'transfer',
      description: `তহবিল স্থানান্তর: ${fromAcc.name} -> ${toAcc.name}. ${notes || ''}`,
      lines: [
        {
          accountId: toAcc._id,
          accountCategory: 'asset',
          accountName: toAcc.name,
          debit: transferAmount,
          credit: 0
        },
        {
          accountId: fromAcc._id,
          accountCategory: 'asset',
          accountName: fromAcc.name,
          debit: 0,
          credit: transferAmount
        }
      ],
      totalDebit: transferAmount,
      totalCredit: transferAmount
    });

    res.json({
      success: true,
      message: 'তহবিল সফলভাবে স্থানান্তর সম্পন্ন হয়েছে।',
      data: { fromAcc, toAcc }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 3. EXPENSES & EXPENSE CATEGORIES
// -------------------------------------------------------------
exports.getExpenseCategories = async (req, res) => {
  try {
    await ensureDefaultAccounts();
    const categories = await ExpenseCategory.find({ isActive: true });
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createExpenseCategory = async (req, res) => {
  try {
    const { name, nameEn, type } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'ক্যাটাগরির নাম আবশ্যক।' });
    const cat = await ExpenseCategory.create({ name, nameEn, type });
    res.status(201).json({ success: true, data: cat });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const { categoryId, startDate, endDate } = req.query;
    let query = {};
    if (categoryId) query.categoryId = categoryId;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    const expenses = await Expense.find(query).sort({ date: -1 });
    res.json({ success: true, data: expenses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createExpense = async (req, res) => {
  try {
    const { categoryId, amount, paymentAccountId, payee, notes, receiptUrl, date } = req.body;
    const expenseAmount = Number(amount);
    if (!categoryId || !expenseAmount || expenseAmount <= 0 || !paymentAccountId) {
      return res.status(400).json({ success: false, message: 'ক্যাটাগরি, পরিমাণ এবং পেমেন্ট একাউন্ট আবশ্যক।' });
    }

    const category = await ExpenseCategory.findById(categoryId);
    const account = await FinancialAccount.findById(paymentAccountId);
    if (!category || !account) {
      return res.status(404).json({ success: false, message: 'ক্যাটাগরি অথবা একাউন্ট পাওয়া যায়নি।' });
    }

    // Deduct from paying account
    account.balance -= expenseAmount;
    await account.save();

    const expenseNumber = 'EXP-' + Date.now().toString(36).toUpperCase();
    const expense = await Expense.create({
      expenseNumber,
      date: date ? new Date(date) : new Date(),
      categoryId: category._id,
      categoryName: category.name,
      amount: expenseAmount,
      paymentAccountId: account._id,
      paymentAccountName: account.name,
      payee: payee || '',
      notes: notes || '',
      receiptUrl: receiptUrl || ''
    });

    // Double entry journal
    const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
    await JournalEntry.create({
      entryNumber,
      referenceType: 'expense',
      referenceId: expenseNumber,
      description: `খরচ প্রদান: ${category.name} (${payee || 'N/A'}) - একাউন্ট: ${account.name}`,
      lines: [
        {
          accountCategory: 'expense',
          accountName: category.name,
          debit: expenseAmount,
          credit: 0
        },
        {
          accountId: account._id,
          accountCategory: 'asset',
          accountName: account.name,
          debit: 0,
          credit: expenseAmount
        }
      ],
      totalDebit: expenseAmount,
      totalCredit: expenseAmount
    });

    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 4. SUPPLIERS & PURCHASES (Weighted Average Costing & Inventory Valuation)
// -------------------------------------------------------------
exports.getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ createdAt: -1 });
    res.json({ success: true, data: suppliers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSupplier = async (req, res) => {
  try {
    const { name, company, phone, email, address, notes } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'সাপ্লায়ারের নাম ও মোবাইল নম্বর আবশ্যক।' });
    }
    const supplier = await Supplier.create({ name, company, phone, email, address, notes });
    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find().sort({ createdAt: -1 });
    res.json({ success: true, data: purchases });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPurchase = async (req, res) => {
  try {
    const { supplierId, items, paidAmount, paymentAccountId, notes, date } = req.body;
    if (!supplierId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'সাপ্লায়ার ও পণ্যের তালিকা আবশ্যক।' });
    }

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return res.status(404).json({ success: false, message: 'সাপ্লায়ার পাওয়া যায়নি।' });

    let totalAmount = 0;
    const processedItems = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      const unitCost = Number(item.unitCost);
      const itemTotal = qty * unitCost;
      totalAmount += itemTotal;

      processedItems.push({
        productId: item.productId,
        variantId: item.variantId || null,
        title: item.title,
        sku: item.sku,
        quantity: qty,
        unitCost,
        totalCost: itemTotal
      });

      // Update product inventory & Weighted Average Cost
      const product = await Product.findById(item.productId);
      if (product) {
        const oldQty = product.stock || 0;
        const oldCost = product.purchaseCost || 0;
        const newQty = oldQty + qty;
        // Weighted Average Cost formula: ((oldQty * oldCost) + (qty * unitCost)) / newQty
        const newAvgCost = newQty > 0 ? Math.round(((oldQty * oldCost) + (qty * unitCost)) / newQty) : unitCost;

        product.stock = newQty;
        product.purchaseCost = newAvgCost;
        await product.save();

        if (item.variantId) {
          await ProductVariant.findByIdAndUpdate(item.variantId, { $inc: { stock: qty } });
        }

        // Record inventory movement
        await InventoryMovement.create({
          productId: product._id,
          variantId: item.variantId || null,
          type: 'purchase_in',
          quantity: qty,
          previousStock: oldQty,
          newStock: newQty,
          reason: `ক্রয় চালান অন্তর্ভুক্তি: ${supplier.name}`
        });
      }
    }

    const paid = Number(paidAmount) || 0;
    const due = Math.max(0, totalAmount - paid);

    // Update supplier ledger
    supplier.totalPurchased += totalAmount;
    supplier.totalPaid += paid;
    supplier.balanceDue += due;
    await supplier.save();

    // Deduct from payment account if paid > 0
    if (paid > 0 && paymentAccountId) {
      const acc = await FinancialAccount.findById(paymentAccountId);
      if (acc) {
        acc.balance -= paid;
        await acc.save();
      }
    }

    const purchaseNumber = 'PO-' + Date.now().toString(36).toUpperCase();
    const purchase = await Purchase.create({
      purchaseNumber,
      supplierId: supplier._id,
      supplierName: supplier.name,
      purchaseDate: date ? new Date(date) : new Date(),
      items: processedItems,
      totalAmount,
      paidAmount: paid,
      dueAmount: due,
      paymentAccountId: paid > 0 ? paymentAccountId : null,
      status: 'received',
      notes: notes || ''
    });

    // Journal Entry
    const lines = [
      {
        accountCategory: 'asset',
        accountName: 'মজুদ পণ্য (Inventory Asset)',
        debit: totalAmount,
        credit: 0
      }
    ];

    if (paid > 0) {
      lines.push({
        accountId: paymentAccountId,
        accountCategory: 'asset',
        accountName: 'পরিশোধিত তহবিল (Cash/Bank)',
        debit: 0,
        credit: paid
      });
    }

    if (due > 0) {
      lines.push({
        accountCategory: 'liability',
        accountName: `সাপ্লায়ার বকেয়া (${supplier.name})`,
        debit: 0,
        credit: due
      });
    }

    const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
    await JournalEntry.create({
      entryNumber,
      referenceType: 'purchase',
      referenceId: purchaseNumber,
      description: `পণ্য ক্রয়: ${supplier.name} - সর্বমোট ৳${totalAmount / 100}`,
      lines,
      totalDebit: totalAmount,
      totalCredit: totalAmount
    });

    res.status(201).json({ success: true, data: purchase });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 5. COD COURIER SETTLEMENTS (Reconcile Collected vs Fees vs Settled)
// -------------------------------------------------------------
exports.getCODSettlements = async (req, res) => {
  try {
    const settlements = await CODSettlement.find().sort({ createdAt: -1 });
    res.json({ success: true, data: settlements });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCODSettlement = async (req, res) => {
  try {
    const {
      courierName,
      orderNumbers,
      totalCollectedAmount,
      courierCharge,
      codFee,
      returnCharge,
      destinationAccountId,
      settlementDate,
      referenceCode,
      notes
    } = req.body;

    const collected = Number(totalCollectedAmount);
    const charge = Number(courierCharge) || 0;
    const fee = Number(codFee) || 0;
    const returnFee = Number(returnCharge) || 0;
    const totalDeductions = charge + fee + returnFee;
    const netSettled = collected - totalDeductions;

    if (!collected || collected <= 0 || !destinationAccountId) {
      return res.status(400).json({
        success: false,
        message: 'কুরিয়ার থেকে উত্তোলিত সর্বমোট পরিমাণ এবং জমা একাউন্ট আবশ্যক।'
      });
    }

    // Duplicate settlement prevention: verify none of the orders are already settled
    if (Array.isArray(orderNumbers) && orderNumbers.length > 0) {
      const existingSettlement = await CODSettlement.findOne({
        orderNumbers: { $in: orderNumbers },
        status: { $ne: 'disputed' }
      });
      if (existingSettlement) {
        return res.status(400).json({
          success: false,
          message: `ডুপ্লিকেট সেটেলমেন্ট ত্রুটি: এক বা একাধিক অর্ডার ইতিমধ্যে সেটেলমেন্ট #${existingSettlement.settlementNumber}-এ নিষ্পত্তি করা হয়েছে।`
        });
      }
    }

    const destAccount = await FinancialAccount.findById(destinationAccountId);
    if (!destAccount) {
      return res.status(404).json({ success: false, message: 'জমা একাউন্ট পাওয়া যায়নি।' });
    }

    // Courier Receivable account
    const courierReceivableAcc = await FinancialAccount.findOne({ type: 'courier_receivable' });
    if (courierReceivableAcc) {
      courierReceivableAcc.balance -= collected;
      await courierReceivableAcc.save();
    }

    // Add settled cash to destination account
    destAccount.balance += netSettled;
    await destAccount.save();

    // Find and update orders if orderNumbers provided
    let matchedOrderIds = [];
    if (Array.isArray(orderNumbers) && orderNumbers.length > 0) {
      const orders = await Order.find({ orderNumber: { $in: orderNumbers } });
      matchedOrderIds = orders.map((o) => o._id);
      await Order.updateMany(
        { orderNumber: { $in: orderNumbers } },
        { $set: { paymentStatus: 'paid', orderStatus: 'completed' } }
      );
    }

    const settlementNumber = 'SETTLE-' + Date.now().toString(36).toUpperCase();
    const settlement = await CODSettlement.create({
      settlementNumber,
      courierName: courierName || 'Steadfast',
      orderIds: matchedOrderIds,
      orderNumbers: orderNumbers || [],
      totalCollectedAmount: collected,
      courierCharge: charge,
      codFee: fee,
      returnCharge: returnFee,
      netSettledAmount: netSettled,
      destinationAccountId: destAccount._id,
      settlementDate: settlementDate ? new Date(settlementDate) : new Date(),
      referenceCode: referenceCode || '',
      notes: notes || '',
      status: 'settled'
    });

    // Update CourierShipment settlement status
    try {
      const { CourierShipment } = require('../models');
      if (Array.isArray(orderNumbers) && orderNumbers.length > 0) {
        await CourierShipment.updateMany(
          { orderNumber: { $in: orderNumbers } },
          { $set: { settlementStatus: 'settled', settlementId: settlement._id } }
        );
      }
    } catch (e) {
      // non-fatal
    }

    // Journal Entry for COD settlement:
    // Debit: Destination Account (Cash/Bank) = netSettled
    // Debit: Operating Expense (Courier Fee) = totalDeductions
    // Credit: Courier Receivable Asset = collected
    const lines = [
      {
        accountId: destAccount._id,
        accountCategory: 'asset',
        accountName: destAccount.name,
        debit: netSettled,
        credit: 0
      }
    ];

    if (totalDeductions > 0) {
      lines.push({
        accountCategory: 'expense',
        accountName: `কুরিয়ার সার্ভিস ফি (${courierName || 'Courier'})`,
        debit: totalDeductions,
        credit: 0
      });
    }

    lines.push({
      accountId: courierReceivableAcc ? courierReceivableAcc._id : null,
      accountCategory: 'asset',
      accountName: 'কুরিয়ার সিওডি রিসিভেবল (Courier Receivable)',
      debit: 0,
      credit: collected
    });

    const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
    await JournalEntry.create({
      entryNumber,
      referenceType: 'courier_settlement',
      referenceId: settlementNumber,
      description: `কুরিয়ার সিওডি সেটেলমেন্ট: ${courierName || 'Steadfast'} - জমা: ৳${netSettled / 100}, কুরিয়ার ফি: ৳${totalDeductions / 100}`,
      lines,
      totalDebit: netSettled + totalDeductions,
      totalCredit: collected
    });

    res.status(201).json({ success: true, data: settlement });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 6. CASHBOOK (Daily & Monthly Running Balance)
// -------------------------------------------------------------
exports.getCashbook = async (req, res) => {
  try {
    const { accountId, startDate, endDate } = req.query;

    let filter = {};
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const journalEntries = await JournalEntry.find(filter).sort({ date: 1 });

    let runningBalance = 0;
    const entries = [];

    for (const je of journalEntries) {
      for (const line of je.lines) {
        if (!accountId || (line.accountId && line.accountId.toString() === accountId)) {
          const debit = line.debit || 0;
          const credit = line.credit || 0;
          runningBalance += (debit - credit);

          entries.push({
            id: je._id,
            entryNumber: je.entryNumber,
            date: je.date,
            description: je.description,
            referenceType: je.referenceType,
            accountName: line.accountName,
            debit,
            credit,
            balance: runningBalance
          });
        }
      }
    }

    res.json({
      success: true,
      data: {
        closingBalance: runningBalance,
        entries
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 7. PROFIT & LOSS STATEMENT & PRODUCT PROFITABILITY
// -------------------------------------------------------------
exports.getProfitLoss = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let orderQuery = { orderStatus: { $in: ['delivered', 'completed'] } };
    let expenseQuery = {};

    if (startDate || endDate) {
      orderQuery.createdAt = {};
      expenseQuery.date = {};
      if (startDate) {
        orderQuery.createdAt.$gte = new Date(startDate);
        expenseQuery.date.$gte = new Date(startDate);
      }
      if (endDate) {
        orderQuery.createdAt.$lte = new Date(endDate);
        expenseQuery.date.$lte = new Date(endDate);
      }
    }

    const orders = await Order.find(orderQuery);
    let grossSales = 0;
    let totalDiscount = 0;
    let netSales = 0;
    let deliveryFeesCollected = 0;
    let totalCOGS = 0;

    orders.forEach((o) => {
      const sub = o.subtotal || 0;
      const disc = o.discountAmount || 0;
      const net = Math.max(0, sub - disc);
      const del = o.deliveryCharge || 0;

      grossSales += sub;
      totalDiscount += disc;
      netSales += net;
      deliveryFeesCollected += del;

      if (o.items && o.items.length > 0) {
        o.items.forEach((item) => {
          const cost = item.purchaseCost !== undefined ? item.purchaseCost : Math.round(item.unitPrice * 0.55);
          totalCOGS += cost * (item.quantity || 1);
        });
      }
    });

    const grossProfit = Math.max(0, netSales - totalCOGS);

    const expenses = await Expense.find(expenseQuery);
    let operatingExpenses = 0;
    const categorizedExpenses = {};

    expenses.forEach((e) => {
      operatingExpenses += e.amount;
      categorizedExpenses[e.categoryName] = (categorizedExpenses[e.categoryName] || 0) + e.amount;
    });

    const netProfit = grossProfit - operatingExpenses;

    res.json({
      success: true,
      data: {
        revenue: {
          grossSales,
          totalDiscount,
          netSales,
          deliveryFeesCollected,
          totalRevenue: netSales + deliveryFeesCollected
        },
        costOfGoodsSold: totalCOGS,
        grossProfit,
        grossProfitMargin: netSales > 0 ? ((grossProfit / netSales) * 100).toFixed(2) + '%' : '0%',
        operatingExpenses,
        categorizedExpenses,
        netProfit,
        netProfitMargin: netSales > 0 ? ((netProfit / netSales) * 100).toFixed(2) + '%' : '0%'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProductProfitability = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true });
    const orders = await Order.find({ orderStatus: { $in: ['delivered', 'completed'] } });

    const stats = {};
    products.forEach((p) => {
      const pid = p._id.toString();
      stats[pid] = {
        id: pid,
        name: p.name,
        sku: p.sku,
        sellingPrice: p.regularPrice || 0,
        purchaseCost: p.purchaseCost || Math.round((p.regularPrice || 0) * 0.55),
        unitsSold: 0,
        totalSalesRevenue: 0,
        totalCost: 0,
        totalProfit: 0
      };
    });

    orders.forEach((o) => {
      if (o.items && o.items.length > 0) {
        o.items.forEach((item) => {
          const pid = item.productId ? item.productId.toString() : null;
          if (pid && stats[pid]) {
            const qty = item.quantity || 1;
            const itemRev = (item.unitPrice || 0) * qty;
            const itemCost = (stats[pid].purchaseCost || 0) * qty;
            stats[pid].unitsSold += qty;
            stats[pid].totalSalesRevenue += itemRev;
            stats[pid].totalCost += itemCost;
            stats[pid].totalProfit += (itemRev - itemCost);
          }
        });
      }
    });

    const report = Object.values(stats).map((p) => ({
      ...p,
      marginPercent: p.totalSalesRevenue > 0 ? ((p.totalProfit / p.totalSalesRevenue) * 100).toFixed(2) + '%' : '0%'
    }));

    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// 8. OWNER CAPITAL & WITHDRAWALS
// -------------------------------------------------------------
exports.recordCapitalOrWithdrawal = async (req, res) => {
  try {
    const { type, amount, accountId, notes } = req.body; // type: 'capital' or 'withdrawal'
    const transAmount = Number(amount);
    if (!type || !transAmount || transAmount <= 0 || !accountId) {
      return res.status(400).json({ success: false, message: 'ধরণ (capital/withdrawal), পরিমাণ ও একাউন্ট আবশ্যক।' });
    }

    const account = await FinancialAccount.findById(accountId);
    if (!account) return res.status(404).json({ success: false, message: 'একাউন্ট পাওয়া যায়নি।' });

    if (type === 'capital') {
      account.balance += transAmount;
    } else {
      account.balance -= transAmount;
    }
    await account.save();

    const entryNumber = 'JE-' + Date.now().toString(36).toUpperCase();
    const isCapital = type === 'capital';

    await JournalEntry.create({
      entryNumber,
      referenceType: isCapital ? 'capital' : 'withdrawal',
      description: isCapital ? `মালিকের মূলধন সংযোজন: ৳${transAmount / 100} (${notes || ''})` : `মালিকের ব্যক্তিগত উত্তোলন: ৳${transAmount / 100} (${notes || ''})`,
      lines: isCapital
        ? [
            { accountId: account._id, accountCategory: 'asset', accountName: account.name, debit: transAmount, credit: 0 },
            { accountCategory: 'equity', accountName: 'মালিকানা স্বত্ব / মূলধন (Owner Capital)', debit: 0, credit: transAmount }
          ]
        : [
            { accountCategory: 'equity', accountName: 'মালিকের উত্তোলন (Owner Withdrawal)', debit: transAmount, credit: 0 },
            { accountId: account._id, accountCategory: 'asset', accountName: account.name, debit: 0, credit: transAmount }
          ],
      totalDebit: transAmount,
      totalCredit: transAmount
    });

    res.json({
      success: true,
      message: isCapital ? 'মূলধন সফলভাবে যুক্ত হয়েছে।' : 'উত্তোলন সফলভাবে লিপিবদ্ধ হয়েছে।',
      data: account
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
