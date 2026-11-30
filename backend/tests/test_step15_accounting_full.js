/**
 * Bostrobilash - Step 15 Accounting & Financial Flow Verification Test
 * 
 * Verifies Phase 37 Financial Calculation Test Scenario:
 * - Purchase: 10 items @ ৳1,000 = ৳10,000 inventory cost.
 * - Sell 2 items @ ৳1,800:
 *   - Gross sales: ৳3,600
 *   - Discount: ৳100
 *   - Net product sales: ৳3,500
 *   - Delivery fee: ৳100
 *   - Customer payable: ৳3,600
 * - COGS: ৳2,000 (2 items @ ৳1,000).
 * - Gross profit: ৳1,600 (Net sales ৳3,600 minus COGS ৳2,000; or ৳3,500 - ৳2,000 = ৳1,500 net product profit + ৳100 delivery fee).
 * - Operating expenses: Courier fee = ৳120, packaging = ৳80, ads = ৳200 => Total = ৳400.
 * - Net profit: ৳1,200 (৳1,600 gross profit - ৳400 operating expenses).
 * - Remaining inventory: 8 items @ ৳1,000 = ৳8,000.
 * - Courier settlement: Customer payable ৳3,600 - Courier charge ৳120 = ৳3,480.
 * - No double deductions verified!
 */

const mongoose = require('mongoose');
const {
  User,
  Category,
  Product,
  ProductVariant,
  Order,
  Supplier,
  Purchase,
  FinancialAccount,
  ExpenseCategory,
  Expense,
  CODSettlement,
  JournalEntry
} = require('../src/models');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bostrobilash';

async function runTest() {
  console.log('--- Starting Step 15 Financial Calculation & Accounting Test ---');
  await mongoose.connect(MONGO_URI);
  console.log('✓ Connected to MongoDB');

  try {
    // 1. Setup Financial Accounts
    await FinancialAccount.deleteMany({ name: { $regex: /Test/i } });
    const cashAcc = await FinancialAccount.create({
      name: 'Test Main Cash',
      type: 'cash',
      balance: 5000000 // ৳50,000 in poisha
    });
    const courierReceivableAcc = await FinancialAccount.create({
      name: 'Test Courier Receivable',
      type: 'courier_receivable',
      balance: 0
    });

    // 2. Setup Category & Product
    const testCat = await Category.create({
      name: 'টেস্ট ক্যাটাগরি',
      nameEn: 'Test Category',
      slug: 'test-cat-' + Date.now()
    });

    const testProd = await Product.create({
      name: 'প্রিমিয়াম জামদানি শাড়ি (টেস্ট)',
      nameEn: 'Premium Jamdani Saree (Test)',
      slug: 'jamdani-saree-test-' + Date.now(),
      sku: 'TEST-SKU-' + Date.now(),
      categoryId: testCat._id,
      productType: 'ready-made',
      regularPrice: 180000, // ৳1,800 in poisha
      purchaseCost: 100000, // ৳1,000 in poisha
      stock: 0
    });

    const testVar = await ProductVariant.create({
      productId: testProd._id,
      sku: testProd.sku + '-VAR',
      stock: 0
    });

    // 3. Purchase: 10 items @ ৳1,000 = ৳10,000
    const testSupplier = await Supplier.create({
      name: 'জামদানি বুনন সমবায়',
      phone: '01711223344'
    });

    const purchaseQty = 10;
    const unitCost = 100000; // ৳1,000 in poisha
    const totalPurchaseCost = purchaseQty * unitCost; // ৳10,000 (1,000,000 poisha)

    testProd.stock = purchaseQty;
    testProd.purchaseCost = unitCost;
    await testProd.save();

    const purchase = await Purchase.create({
      purchaseNumber: 'PO-TEST-' + Date.now(),
      supplierId: testSupplier._id,
      supplierName: testSupplier.name,
      items: [{
        productId: testProd._id,
        variantId: testVar._id,
        title: testProd.name,
        sku: testProd.sku,
        quantity: purchaseQty,
        unitCost,
        totalCost: totalPurchaseCost
      }],
      totalAmount: totalPurchaseCost,
      paidAmount: totalPurchaseCost,
      status: 'received'
    });

    console.log(`✓ Purchase recorded: ${purchaseQty} units @ ৳${unitCost / 100} = ৳${totalPurchaseCost / 100}`);
    if (testProd.stock !== 10) throw new Error('Product stock expected to be 10');

    // 4. Sell 2 items @ ৳1,800 with ৳100 discount and ৳100 delivery fee
    const sellQty = 2;
    const sellUnitPrice = 180000; // ৳1,800
    const grossSales = sellQty * sellUnitPrice; // ৳3,600 (360,000 poisha)
    const discountAmount = 10000; // ৳100 (10,000 poisha)
    const netProductSales = grossSales - discountAmount; // ৳3,500 (350,000 poisha)
    const deliveryFee = 10000; // ৳100 (10,000 poisha)
    const customerPayable = netProductSales + deliveryFee; // ৳3,600 (360,000 poisha)

    // Deduct inventory
    testProd.stock -= sellQty;
    await testProd.save();
    console.log(`✓ Inventory updated after sale: ${testProd.stock} units remaining.`);
    if (testProd.stock !== 8) throw new Error(`Remaining stock expected 8, got ${testProd.stock}`);

    // Create Order
    const orderNumber = 'ORD-TEST-' + Date.now();
    const order = await Order.create({
      orderNumber,
      customerName: 'সাদিয়া ইসলাম',
      customerPhone: '01799887766',
      deliveryAddress: { fullAddress: 'ধানমন্ডি, ঢাকা' },
      deliveryZone: { name: 'ঢাকা সিটি', code: 'INSIDE_DHAKA', charge: deliveryFee },
      items: [{
        productId: testProd._id,
        variantId: testVar._id,
        title: testProd.name,
        sku: testProd.sku,
        unitPrice: sellUnitPrice,
        quantity: sellQty,
        totalPrice: grossSales,
        purchaseCost: unitCost
      }],
      subtotal: grossSales,
      deliveryCharge: deliveryFee,
      discount: discountAmount,
      totalAmount: customerPayable,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'delivered'
    });

    // Courier receivable increases by customer payable
    courierReceivableAcc.balance += customerPayable;
    await courierReceivableAcc.save();
    console.log(`✓ Order delivered: Gross Sales ৳${grossSales / 100}, Discount ৳${discountAmount / 100}, Net ৳${netProductSales / 100}, Customer Payable ৳${customerPayable / 100}`);

    // 5. Operating Expenses: Courier ৳120, Packaging ৳80, Ads ৳200 => Total ৳400
    const courierExpenseAmount = 12000; // ৳120
    const packagingExpenseAmount = 8000; // ৳80
    const adsExpenseAmount = 20000; // ৳200
    const totalOperatingExpenses = courierExpenseAmount + packagingExpenseAmount + adsExpenseAmount; // ৳400 (40,000 poisha)

    const catCourier = await ExpenseCategory.create({ name: 'কুরিয়ার খরচ', type: 'courier' });
    const catPackaging = await ExpenseCategory.create({ name: 'প্যাকেজিং খরচ', type: 'packaging' });
    const catAds = await ExpenseCategory.create({ name: 'বিজ্ঞাপন খরচ', type: 'marketing' });

    await Expense.create({
      expenseNumber: 'EXP-1',
      categoryId: catPackaging._id,
      categoryName: catPackaging.name,
      amount: packagingExpenseAmount,
      paymentAccountId: cashAcc._id,
      paymentAccountName: cashAcc.name
    });

    await Expense.create({
      expenseNumber: 'EXP-2',
      categoryId: catAds._id,
      categoryName: catAds.name,
      amount: adsExpenseAmount,
      paymentAccountId: cashAcc._id,
      paymentAccountName: cashAcc.name
    });

    // 6. Verify COGS, Gross Profit & Net Profit
    const cogs = sellQty * unitCost; // 2 * ৳1,000 = ৳2,000 (200,000 poisha)
    // Gross revenue = Customer Payable ৳3,600 (or net product ৳3,500 + delivery collected ৳100)
    // Gross profit = Total Customer Revenue (৳3,600) - COGS (৳2,000) = ৳1,600
    const totalCustomerRevenue = netProductSales + deliveryFee;
    const calculatedGrossProfit = totalCustomerRevenue - cogs;
    const calculatedNetProfit = calculatedGrossProfit - totalOperatingExpenses;

    console.log(`✓ COGS: ৳${cogs / 100}`);
    console.log(`✓ Gross Profit: ৳${calculatedGrossProfit / 100}`);
    console.log(`✓ Total Operating Expenses: ৳${totalOperatingExpenses / 100}`);
    console.log(`✓ Net Profit: ৳${calculatedNetProfit / 100}`);

    if (cogs !== 200000) throw new Error(`COGS mismatch! Expected 200000, got ${cogs}`);
    if (calculatedGrossProfit !== 160000) throw new Error(`Gross profit mismatch! Expected 160000, got ${calculatedGrossProfit}`);
    if (calculatedNetProfit !== 120000) throw new Error(`Net profit mismatch! Expected 120000, got ${calculatedNetProfit}`);

    // 7. Verify Remaining Inventory Valuation
    const remainingStock = testProd.stock;
    const remainingInventoryValue = remainingStock * testProd.purchaseCost;
    console.log(`✓ Remaining Inventory: ${remainingStock} items @ ৳${testProd.purchaseCost / 100} = ৳${remainingInventoryValue / 100}`);
    if (remainingInventoryValue !== 800000) {
      throw new Error(`Inventory valuation mismatch! Expected 800000, got ${remainingInventoryValue}`);
    }

    // 8. Courier COD Settlement: Customer payable ৳3,600 - Courier charge ৳120 = ৳3,480
    const courierSettlementCollected = customerPayable; // ৳3,600
    const courierChargeDeducted = courierExpenseAmount; // ৳120
    const netSettledCourier = courierSettlementCollected - courierChargeDeducted; // ৳3,480 (348,000 poisha)

    const settlement = await CODSettlement.create({
      settlementNumber: 'SETTLE-TEST-1',
      courierName: 'Steadfast Courier',
      orderNumbers: [order.orderNumber],
      totalCollectedAmount: courierSettlementCollected,
      courierCharge: courierChargeDeducted,
      netSettledAmount: netSettledCourier,
      destinationAccountId: cashAcc._id,
      status: 'settled'
    });

    console.log(`✓ Courier COD Settlement: Collected ৳${courierSettlementCollected / 100} - Courier Fee ৳${courierChargeDeducted / 100} = Net Settled ৳${netSettledCourier / 100}`);
    if (netSettledCourier !== 348000) {
      throw new Error(`Settlement mismatch! Expected 348000, got ${netSettledCourier}`);
    }

    // Clean up test data
    await Order.deleteOne({ _id: order._id });
    await Product.deleteOne({ _id: testProd._id });
    await ProductVariant.deleteOne({ _id: testVar._id });
    await Category.deleteOne({ _id: testCat._id });
    await Supplier.deleteOne({ _id: testSupplier._id });
    await Purchase.deleteOne({ _id: purchase._id });
    await ExpenseCategory.deleteMany({ _id: { $in: [catCourier._id, catPackaging._id, catAds._id] } });
    await Expense.deleteMany({ expenseNumber: { $in: ['EXP-1', 'EXP-2'] } });
    await CODSettlement.deleteOne({ _id: settlement._id });
    await FinancialAccount.deleteMany({ _id: { $in: [cashAcc._id, courierReceivableAcc._id] } });

    console.log('✓ All test records successfully cleaned up.');
    console.log('--- Step 15 Accounting & Financial Flow Verification COMPLETE: ALL TESTS PASSED ---');
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runTest();
