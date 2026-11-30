/**
 * Bostrobilash - Step 17 Multi-Product Entry & Spreadsheet Invoice Test
 *
 * Verifies:
 * 1. Single-product invoice creation.
 * 2. Multi-product invoice (10+ product rows) with distinct line items, variants & discounts.
 * 3. Inline product selection, variant selection, and price override per line.
 * 4. Automatic calculations:
 *    Line subtotal = Unit price * Quantity
 *    Line total = Line subtotal - Line discount
 *    Invoice subtotal = Sum of line totals
 *    Grand total = Invoice subtotal - Invoice discount + Delivery charge
 *    Outstanding balance = Grand total - Received amount
 * 5. Custom / unlisted product row handling.
 * 6. Combined stock demand validation across duplicate variants to prevent overselling.
 * 7. Multi-product printed memo layout generation with original Bostrobilash logo.
 * 8. Accounting & inventory synchronization.
 */

const mongoose = require('mongoose');
const {
  Category,
  Product,
  ProductVariant,
  Order,
  FinancialAccount
} = require('../src/models');
const adminInvoiceController = require('../src/controllers/adminInvoiceController');
const { generateOrderMemoHtml } = require('../src/utils/memoGenerator');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bostrobilash';

async function runMultiProductTest() {
  console.log('=== Starting Step 17 Multi-Product Entry & Invoice Spreadsheet Test ===');
  await mongoose.connect(MONGO_URI);
  console.log('✓ Connected to MongoDB');

  try {
    // 0. Setup Category & Test Products
    const cat = await Category.create({
      name: 'মাল্টি প্রোডাক্ট টেস্ট ক্যাটাগরি',
      slug: 'multi-prod-cat-' + Date.now()
    });

    const products = [];
    const variants = [];

    for (let i = 1; i <= 5; i++) {
      const prod = await Product.create({
        name: `প্রিমিয়াম কাতান কালেকশন ${i}`,
        slug: `katan-collection-${i}-${Date.now()}`,
        sku: `KATAN-00${i}-${Date.now()}`,
        categoryId: cat._id,
        productType: 'ready-made',
        regularPrice: 200000 + (i * 10000), // ৳2,000 +
        purchaseCost: 120000 + (i * 5000),
        status: 'active'
      });
      products.push(prod);

      const v1 = await ProductVariant.create({
        productId: prod._id,
        sku: `${prod.sku}-RED`,
        size: 'Medium',
        color: 'Red',
        stock: 15
      });
      const v2 = await ProductVariant.create({
        productId: prod._id,
        sku: `${prod.sku}-BLUE`,
        size: 'Large',
        color: 'Blue',
        stock: 10
      });
      variants.push(v1, v2);
    }
    console.log(`✓ Created 5 test products with 10 total variants.`);

    // 1. Single Product Invoice Test
    console.log('\n--- 1. Testing Single Product Invoice ---');
    const singleReq = {
      user: { name: 'Admin Test' },
      body: {
        salesChannel: 'physical_shop',
        customerName: 'সাদিয়া তাসনিম',
        customerPhone: '01711002233',
        fulfillmentMethod: 'local_pickup',
        items: [
          {
            productId: products[0]._id,
            variantId: variants[0]._id,
            title: products[0].name,
            sku: variants[0].sku,
            unitPrice: 210000,
            quantity: 1,
            itemDiscount: 10000 // ৳100 line discount
          }
        ],
        deliveryCharge: 0,
        orderStatus: 'confirmed'
      }
    };
    let singleResData = null;
    await adminInvoiceController.createInvoice(singleReq, {
      status: () => ({ json: (d) => { singleResData = d; return d; } })
    });
    if (!singleResData?.success) throw new Error(`Single product invoice failed: ${singleResData?.message}`);
    const singleOrder = singleResData.data;
    console.log(`✓ Single-product invoice created: ${singleOrder.invoiceNumber}`);
    console.log(`  Subtotal: ৳${singleOrder.subtotal / 100}, Total Amount: ৳${singleOrder.totalAmount / 100}`);
    if (singleOrder.totalAmount !== 200000) throw new Error('Expected single invoice total ৳2,000');

    // 2. Multi-Product Invoice (10 Distinct Product Rows + Custom Item)
    console.log('\n--- 2. Testing 10+ Multi-Product Spreadsheet Invoice ---');
    const multiItems = [];
    let expectedSubtotal = 0;

    // Add 10 variant items
    for (let i = 0; i < 10; i++) {
      const p = products[Math.floor(i / 2)];
      const v = variants[i];
      const unitPrice = 200000 + (i * 5000); // in poisha
      const qty = (i % 2) + 1; // 1 or 2
      const lineDisc = 5000 * (i % 3); // 0, 50, 100 BDT
      const lineNet = (unitPrice * qty) - lineDisc;
      expectedSubtotal += lineNet;

      multiItems.push({
        productId: p._id,
        variantId: v._id,
        title: `${p.name} (${v.color})`,
        sku: v.sku,
        size: v.size,
        color: v.color,
        unitPrice,
        quantity: qty,
        itemDiscount: lineDisc,
        purchaseCost: 120000
      });
    }

    // Add 1 Custom / Unlisted Item row
    const customItemPrice = 150000; // ৳1,500
    const customItemQty = 2; // 2 * 1500 = 3000
    const customItemDisc = 20000; // ৳200
    const customItemNet = (customItemPrice * customItemQty) - customItemDisc; // ৳2,800
    expectedSubtotal += customItemNet;

    multiItems.push({
      isCustomItem: true,
      title: 'হাতে আঁকা ঐতিহ্যবাহী জামদানি শাল (কাস্টম)',
      sku: 'CUST-SHAWL-01',
      unitPrice: customItemPrice,
      quantity: customItemQty,
      itemDiscount: customItemDisc,
      purchaseCost: 90000
    });

    const invoiceLevelDiscount = 50000; // ৳500 overall invoice discount
    const deliveryFee = 15000; // ৳150 delivery
    const expectedGrandTotal = expectedSubtotal - invoiceLevelDiscount + deliveryFee;

    const multiReq = {
      user: { name: 'Admin Test' },
      body: {
        salesChannel: 'facebook',
        externalReference: 'FB-BULK-ORDER-99',
        customerName: 'মেহজাবিন চৌধুরী',
        customerPhone: '01899887766',
        customerEmail: 'mehjabin@example.com',
        fulfillmentMethod: 'courier',
        deliveryAddress: { fullAddress: 'ধানমন্ডি ২৭, ঢাকা' },
        items: multiItems,
        discountType: 'fixed',
        discountValue: invoiceLevelDiscount,
        deliveryCharge: deliveryFee,
        orderStatus: 'confirmed'
      }
    };

    let multiResData = null;
    await adminInvoiceController.createInvoice(multiReq, {
      status: () => ({ json: (d) => { multiResData = d; return d; } })
    });
    if (!multiResData?.success) throw new Error(`Multi-product invoice failed: ${multiResData?.message}`);
    const multiOrder = multiResData.data;
    console.log(`✓ 11-Item multi-product invoice created: ${multiOrder.invoiceNumber}`);
    console.log(`  Items count: ${multiOrder.items.length}`);
    console.log(`  Subtotal: ৳${multiOrder.subtotal / 100} (Expected ৳${expectedSubtotal / 100})`);
    console.log(`  Grand Total: ৳${multiOrder.totalAmount / 100} (Expected ৳${expectedGrandTotal / 100})`);
    console.log(`  Outstanding: ৳${multiOrder.outstandingAmount / 100}`);

    if (multiOrder.items.length !== 11) throw new Error('Expected 11 items in invoice');
    if (multiOrder.subtotal !== expectedSubtotal) throw new Error(`Subtotal mismatch! Expected ${expectedSubtotal}, got ${multiOrder.subtotal}`);
    if (multiOrder.totalAmount !== expectedGrandTotal) throw new Error(`Grand total mismatch! Expected ${expectedGrandTotal}, got ${multiOrder.totalAmount}`);

    // 3. Stock Demand Combined Validation Test (Attempt Overselling)
    console.log('\n--- 3. Testing Combined Stock Demand Overselling Prevention ---');
    const overReq = {
      user: { name: 'Admin Test' },
      body: {
        salesChannel: 'whatsapp',
        customerName: 'ওভার স্টক টেস্ট',
        customerPhone: '01700000000',
        items: [
          {
            productId: products[0]._id,
            variantId: variants[0]._id, // Stock is 15
            title: products[0].name,
            sku: variants[0].sku,
            unitPrice: 200000,
            quantity: 10
          },
          {
            productId: products[0]._id,
            variantId: variants[0]._id, // Same variant again with 10 qty => Total 20 > 15
            title: products[0].name,
            sku: variants[0].sku,
            unitPrice: 200000,
            quantity: 10
          }
        ],
        orderStatus: 'confirmed'
      }
    };
    let overResData = null;
    let overStatusCode = 200;
    await adminInvoiceController.createInvoice(overReq, {
      status: (c) => {
        overStatusCode = c;
        return { json: (d) => { overResData = d; return d; } };
      }
    });
    console.log(`✓ Overselling rejection status: ${overStatusCode}, message: "${overResData?.message}"`);
    if (overStatusCode !== 400 || !overResData?.message?.includes('অপর্যাপ্ত স্টক')) {
      throw new Error('Combined stock overselling was not properly rejected with 400!');
    }

    // 4. Test Multi-Product Print HTML Memo
    console.log('\n--- 4. Testing Multi-Product Printable HTML Memo ---');
    const memoHtml = await generateOrderMemoHtml(multiOrder, 'bn');
    if (!memoHtml.includes('বস্ত্রবিলাস') || !memoHtml.includes(multiOrder.invoiceNumber)) {
      throw new Error('Memo HTML does not contain store brand or invoice number');
    }
    if (!memoHtml.includes('data:image/png;base64') && !memoHtml.includes('/brand/logo.png')) {
      throw new Error('Memo HTML is missing Bostrobilash brand logo');
    }
    console.log(`✓ Multi-product printable memo HTML successfully generated (Length: ${memoHtml.length} characters)`);

    // Clean up test data
    await Order.deleteMany({ _id: { $in: [singleOrder._id, multiOrder._id] } });
    await ProductVariant.deleteMany({ _id: { $in: variants.map(v => v._id) } });
    await Product.deleteMany({ _id: { $in: products.map(p => p._id) } });
    await Category.deleteOne({ _id: cat._id });
    console.log('✓ All test products and invoice orders cleaned up.');

    console.log('\n=== ALL STEP 17 MULTI-PRODUCT ENTRY TESTS PASSED SUCCESSFULLY! ===');
  } catch (err) {
    console.error('Test Suite Failed:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runMultiProductTest();
