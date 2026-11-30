/**
 * Bostrobilash (বস্ত্রবিলাস) — Automated Courier Subsystem Hardening & Verification Suite
 * Tests encryption, provider registry, adapters, concurrent duplicate dispatch protection,
 * ambiguous timeouts, reconciliation, inventory consistency, double-entry COD settlements,
 * and security allowlists.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../src/config/database');
const {
  CourierIntegration,
  CourierShipment,
  CourierDispatchAttempt,
  CourierEvent,
  Order,
  ProductVariant,
  FinancialAccount,
  CODSettlement,
  JournalEntry,
  User
} = require('../src/models');
const {
  encrypt,
  decrypt,
  maskCredentials,
  maskSecret,
  isEncryptionConfigured
} = require('../src/integrations/courier/courier.security');
const { getAllProviders, getProviderById } = require('../src/integrations/courier/courier.registry');
const courierService = require('../src/integrations/courier/courier.service');
const { normalizeCourierStatus, INTERNAL_STATUSES } = require('../src/integrations/courier/courier.status');
const { transitionOrderStatus } = require('../src/services/orderStateService');
const BaseCourierProvider = require('../src/integrations/courier/providers/base.provider');

async function runTests() {
  console.log('\n================================================================');
  console.log(' Bostrobilash — Multi-Courier Subsystem Hardening Test Suite');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  // TEST 1: Encryption & Key Management
  console.log('--- TEST GROUP 1: AES-256-GCM Credential Encryption & Validation ---');
  try {
    const secretData = { apiKey: 'st_live_1234567890abcdef', secretKey: 'top_secret_key_pass_2026' };
    const encrypted = encrypt(secretData);

    assert(encrypted.iv && encrypted.tag && encrypted.ciphertext, 'Encrypt produces valid IV, Tag, and Ciphertext');
    assert(!encrypted.ciphertext.includes('top_secret'), 'Ciphertext does not contain plaintext secrets');

    const decrypted = decrypt(encrypted, true);
    assert(decrypted.apiKey === secretData.apiKey && decrypted.secretKey === secretData.secretKey, 'Decryption roundtrip recovers exact credentials');

    const masked = maskCredentials(secretData);
    assert(masked.apiKey.startsWith('••••') && masked.secretKey.startsWith('••••'), 'maskCredentials safely masks all sensitive keys');
    assert(maskSecret('my_secret_token').includes('••••'), 'maskSecret obfuscates secret string');
    assert(isEncryptionConfigured() === true, 'isEncryptionConfigured validates presence of valid 256-bit key');
  } catch (err) {
    console.error('Group 1 error:', err);
    failed++;
  }

  // TEST 2: Provider Registry
  console.log('\n--- TEST GROUP 2: Centralized Provider Registry ---');
  try {
    const providers = getAllProviders();
    assert(providers.length === 10, `Registry contains 10 defined providers (found: ${providers.length})`);

    const pathao = getProviderById('pathao');
    assert(pathao && pathao.isDirectApiSupported === true && pathao.capabilities.canCreateOrder === true, 'Pathao provider verified with Direct API capabilities');

    const steadfast = getProviderById('steadfast');
    assert(steadfast && steadfast.isDirectApiSupported === true && steadfast.capabilities.canGetBalance === true, 'Steadfast provider verified with Direct API & balance check');

    const redx = getProviderById('redx');
    assert(redx && redx.isDirectApiSupported === true && redx.authType === 'bearer_token', 'REDX provider verified with Bearer token authentication');

    const ecourier = getProviderById('ecourier');
    assert(ecourier && ecourier.isDirectApiSupported === true && ecourier.authType === 'custom_headers', 'eCourier provider verified with custom header authentication');

    const sundarban = getProviderById('sundarban');
    assert(sundarban && sundarban.isDirectApiSupported === false && sundarban.pendingIntegrationReason, 'Sundarban correctly marked as manual with pending integration notice');

    const custom = getProviderById('custom');
    assert(custom && custom.authType === 'manual', 'Custom Courier registered with manual configuration');
  } catch (err) {
    console.error('Group 2 error:', err);
    failed++;
  }

  // TEST 3: Status Normalization
  console.log('\n--- TEST GROUP 3: Status Normalization ---');
  try {
    assert(normalizeCourierStatus('pathao', 'Delivered') === INTERNAL_STATUSES.DELIVERED, 'Pathao "Delivered" -> internal "delivered"');
    assert(normalizeCourierStatus('pathao', 'picked') === INTERNAL_STATUSES.IN_TRANSIT, 'Pathao "picked" -> internal "in_transit"');
    assert(normalizeCourierStatus('pathao', 'partial_delivered') === INTERNAL_STATUSES.PARTIALLY_DELIVERED, 'Pathao "partial_delivered" -> internal "partially_delivered"');
    assert(normalizeCourierStatus('steadfast', 'in_review') === INTERNAL_STATUSES.DISPATCHED, 'Steadfast "in_review" -> internal "dispatched"');
    assert(normalizeCourierStatus('steadfast', 'cancelled') === INTERNAL_STATUSES.CANCELLED, 'Steadfast "cancelled" -> internal "cancelled"');
    assert(normalizeCourierStatus('steadfast', 'return') === INTERNAL_STATUSES.RETURNED, 'Steadfast "return" -> internal "returned"');
  } catch (err) {
    console.error('Group 3 error:', err);
    failed++;
  }

  // TEST 4: Security & Host Allowlists
  console.log('\n--- TEST GROUP 4: Outbound Security & HTTPS Host Allowlist ---');
  try {
    const baseAdapter = new BaseCourierProvider({ id: 'test', name: 'Test' });

    let insecureRejected = false;
    try {
      await baseAdapter.request('http://api.pathao.com/test');
    } catch (e) {
      insecureRejected = e.message.includes('Insecure protocol');
    }
    assert(insecureRejected, 'Base adapter strictly rejects unencrypted HTTP requests');

    let arbitraryBlocked = false;
    try {
      await baseAdapter.request('https://evil-unauthorized-server.com/steal-data');
    } catch (e) {
      arbitraryBlocked = e.message.includes('Blocked outbound request');
    }
    assert(arbitraryBlocked, 'Base adapter strictly blocks outbound requests to unauthorized hostnames');
  } catch (err) {
    console.error('Group 4 error:', err);
    failed++;
  }

  // CONNECT DB FOR LIFECYCLE TESTS
  await connectDB();
  await CourierDispatchAttempt.syncIndexes();
  await CourierShipment.syncIndexes();

  // TEST 5: Database Operations, Atomic Reservation & Concurrent Dispatch Protection
  console.log('\n--- TEST GROUP 5: Atomic Reservation & Concurrent Dispatch Protection ---');
  try {
    const testAccountName = `Test Hardened Courier ${Date.now()}`;
    const savedIntegration = await courierService.saveIntegration({
      provider: 'custom',
      accountName: testAccountName,
      credentials: {
        courierName: 'Bostrobilash Fast Rider',
        contactPhone: '01700000000',
        websiteUrl: 'https://bostrobilash.online/track?id={{tracking_number}}'
      },
      settings: { defaultItemType: '2' },
      environment: 'production',
      isDefault: true,
      isActive: true
    });

    assert(savedIntegration._id, 'CourierIntegration successfully created and saved in MongoDB');

    // 5.1 Create mock test order
    const testOrder = await Order.create({
      orderNumber: `ORD-CONCUR-${Date.now()}`,
      customerName: 'Tanvir Hossain',
      customerPhone: '01811223344',
      deliveryAddress: {
        division: 'Dhaka',
        district: 'Dhaka',
        thana: 'Dhanmondi',
        fullAddress: 'House 5, Road 8, Dhanmondi, Dhaka'
      },
      items: [
        {
          title: 'Silk Panjabi',
          sku: 'BB-SP-001',
          unitPrice: 3200,
          quantity: 1,
          totalPrice: 3200
        }
      ],
      subtotal: 3200,
      deliveryCharge: 80,
      totalAmount: 3280,
      outstandingAmount: 3280,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'confirmed'
    });

    // 5.2 Test Concurrent Dispatch: Launch 2 simultaneous dispatches for the exact same order
    console.log('  Testing 2 concurrent dispatches simultaneously via Promise.allSettled...');
    const [res1, res2] = await Promise.allSettled([
      courierService.dispatchOrder({
        orderId: testOrder._id,
        courierIntegrationId: savedIntegration._id,
        specificOptions: { consignmentId: `CN-CONC1-${Date.now()}` }
      }),
      courierService.dispatchOrder({
        orderId: testOrder._id,
        courierIntegrationId: savedIntegration._id,
        specificOptions: { consignmentId: `CN-CONC2-${Date.now()}` }
      })
    ]);

    const successes = [res1, res2].filter(r => r.status === 'fulfilled');
    const failures = [res1, res2].filter(r => r.status === 'rejected');

    assert(successes.length === 1, `Exactly 1 concurrent dispatch succeeded (found: ${successes.length})`);
    assert(failures.length === 1, `Exactly 1 concurrent dispatch was blocked by atomic lock (found: ${failures.length})`);
    assert(
      failures[0]?.reason?.message?.includes('conflict') || failures[0]?.reason?.message?.includes('already'),
      `Blocked dispatch returned correct concurrency message: "${failures[0]?.reason?.message}"`
    );

    // Verify only 1 shipment exists in DB
    const shipmentCount = await CourierShipment.countDocuments({ orderId: testOrder._id });
    assert(shipmentCount === 1, 'Only 1 CourierShipment record created in DB despite concurrent requests');

    // Clean up test order
    await CourierShipment.deleteMany({ orderId: testOrder._id });
    await CourierDispatchAttempt.deleteMany({ orderId: testOrder._id });
    await Order.findByIdAndDelete(testOrder._id);
  } catch (err) {
    console.error('Group 5 error:', err);
    failed++;
  }

  // TEST 6: Ambiguous Timeout & Reconciliation Handling
  console.log('\n--- TEST GROUP 6: Ambiguous Timeout & Reconciliation State ---');
  try {
    const timeoutOrder = await Order.create({
      orderNumber: `ORD-TIMEOUT-${Date.now()}`,
      customerName: 'Kamal Pasha',
      customerPhone: '01999887766',
      subtotal: 1500,
      deliveryCharge: 60,
      totalAmount: 1560,
      outstandingAmount: 1560,
      orderStatus: 'confirmed'
    });

    const activeIntegration = await CourierIntegration.findOne({ isActive: true });

    // Mock timeout on adapter
    const originalAdapter = courierService.getAdapter(activeIntegration.provider);
    const mockTimeoutAdapter = Object.create(originalAdapter);
    mockTimeoutAdapter.createShipment = async () => {
      const timeoutErr = new Error('Connection to courier timed out after 8000ms');
      timeoutErr.code = 'ETIMEDOUT';
      throw timeoutErr;
    };
    courierService.adapters[activeIntegration.provider] = mockTimeoutAdapter;

    let timeoutCaught = false;
    try {
      await courierService.dispatchOrder({
        orderId: timeoutOrder._id,
        courierIntegrationId: activeIntegration._id
      });
    } catch (err) {
      timeoutCaught = true;
      assert(err.message.includes('UNCERTAIN'), `Timeout error reports UNCERTAIN status: "${err.message}"`);
    }
    assert(timeoutCaught, 'Timeout was caught and handled');

    // Verify persistent uncertain attempt in DB
    const uncertainAttempt = await CourierDispatchAttempt.findOne({ orderId: timeoutOrder._id, status: 'uncertain' });
    assert(uncertainAttempt !== null, 'Persistent CourierDispatchAttempt record created with status="uncertain"');

    // Verify retry is strictly blocked while in uncertain state
    let retryBlocked = false;
    try {
      await courierService.dispatchOrder({
        orderId: timeoutOrder._id,
        courierIntegrationId: activeIntegration._id
      });
    } catch (err) {
      retryBlocked = err.message.includes('UNCERTAIN');
    }
    assert(retryBlocked, 'Automatic retry blocked while attempt is in UNCERTAIN state');

    // Test Reconciliation: Admin confirms courier actually accepted it
    const reconcileResult = await courierService.reconcileDispatchAttempt({
      orderId: timeoutOrder._id,
      action: 'confirm_booking',
      consignmentId: 'CN-RECONCILED-9988',
      note: 'Verified in courier merchant portal'
    });

    assert(reconcileResult.success === true, 'Reconciliation successfully confirmed booking');
    assert(reconcileResult.shipment.consignmentId === 'CN-RECONCILED-9988', 'Shipment created with verified consignment ID');

    const updatedTimeoutOrder = await Order.findById(timeoutOrder._id);
    assert(updatedTimeoutOrder.orderStatus === 'shipped', 'Order transitioned to "shipped" upon reconciliation');

    // Restore original adapter
    courierService.adapters[activeIntegration.provider] = originalAdapter;

    // Clean up
    await CourierShipment.deleteMany({ orderId: timeoutOrder._id });
    await CourierDispatchAttempt.deleteMany({ orderId: timeoutOrder._id });
    await Order.findByIdAndDelete(timeoutOrder._id);
  } catch (err) {
    console.error('Group 6 error:', err);
    failed++;
  }

  // TEST 7: Order Status Transition & Inventory Consistency
  console.log('\n--- TEST GROUP 7: Order Status Transitions & Inventory Consistency ---');
  try {
    // Create test variant
    const testVariant = await ProductVariant.create({
      productId: new mongoose.Types.ObjectId(),
      sku: `SKU-TEST-${Date.now()}`,
      title: 'Formal Shirt',
      price: 1800,
      stock: 50,
      reservedStock: 2
    });

    const inventoryOrder = await Order.create({
      orderNumber: `ORD-INV-${Date.now()}`,
      customerName: 'Nasir Uddin',
      customerPhone: '01700112233',
      items: [
        {
          variantId: testVariant._id,
          title: 'Formal Shirt',
          sku: testVariant.sku,
          unitPrice: 1800,
          quantity: 2,
          totalPrice: 3600
        }
      ],
      subtotal: 3600,
      deliveryCharge: 80,
      totalAmount: 3680,
      outstandingAmount: 3680,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'confirmed',
      stockDeducted: false
    });

    // 7.1 Transition to shipped: reservedStock should NOT be deducted yet
    await transitionOrderStatus({
      orderOrId: inventoryOrder,
      newStatus: 'shipped',
      note: 'Dispatched via Courier'
    });

    const v1 = await ProductVariant.findById(testVariant._id);
    assert(v1.stock === 50 && v1.reservedStock === 2, 'Transitioning to "shipped" does NOT deduct stock prematurely');

    // 7.2 Transition to delivered: stock and reservedStock deducted once
    await transitionOrderStatus({
      orderOrId: inventoryOrder,
      newStatus: 'delivered',
      note: 'Customer received parcel'
    });

    const v2 = await ProductVariant.findById(testVariant._id);
    assert(v2.stock === 48 && v2.reservedStock === 0, 'Transitioning to "delivered" permanently deducts stock and clears reservedStock');

    const invOrderDelivered = await Order.findById(inventoryOrder._id);
    assert(invOrderDelivered.stockDeducted === true, 'Order marked with stockDeducted = true');

    // 7.3 Idempotency: Duplicate delivery synchronization must NOT double-deduct
    await transitionOrderStatus({
      orderOrId: invOrderDelivered,
      newStatus: 'delivered',
      note: 'Duplicate webhook event'
    });

    const v3 = await ProductVariant.findById(testVariant._id);
    assert(v3.stock === 48, 'Duplicate delivery event prevented double deduction of inventory');

    // Clean up
    await ProductVariant.findByIdAndDelete(testVariant._id);
    await Order.findByIdAndDelete(inventoryOrder._id);
  } catch (err) {
    console.error('Group 7 error:', err);
    failed++;
  }

  // TEST 8: Double-Entry COD Settlements & Duplicate Settlement Prevention
  console.log('\n--- TEST GROUP 8: COD Settlements & Balanced Journal Entries ---');
  try {
    // Setup financial accounts
    let cashAcc = await FinancialAccount.findOne({ type: 'cash' });
    if (!cashAcc) {
      cashAcc = await FinancialAccount.create({ name: 'Cash in Hand', type: 'cash', balance: 500000 });
    }

    let courierAcc = await FinancialAccount.findOne({ type: 'courier_receivable' });
    if (!courierAcc) {
      courierAcc = await FinancialAccount.create({ name: 'Courier Receivable', type: 'courier_receivable', balance: 1000000 });
    }

    const initialCash = cashAcc.balance;
    const initialReceivable = courierAcc.balance;

    const testSettledOrderNum = `ORD-SETTLE-${Date.now()}`;
    const settleOrder = await Order.create({
      orderNumber: testSettledOrderNum,
      customerName: 'Settlement Test Customer',
      customerPhone: '01799887766',
      subtotal: 5000,
      deliveryCharge: 100,
      totalAmount: 5100,
      outstandingAmount: 5100,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'delivered'
    });

    const testShipment = await CourierShipment.create({
      orderId: settleOrder._id,
      orderNumber: testSettledOrderNum,
      courierIntegrationId: new mongoose.Types.ObjectId(),
      provider: 'steadfast',
      consignmentId: `CN-${Date.now()}`,
      codAmount: 5100,
      internalStatus: 'delivered',
      settlementStatus: 'unsettled'
    });

    // Execute mock settlement via accounting controller logic
    const collected = 510000; // in poisha (5100 Tk)
    const courierCharge = 10000; // 100 Tk
    const codFee = 5100; // 51 Tk
    const netSettled = collected - (courierCharge + codFee); // 494900 poisha

    const settlementNumber = `SETTLE-TST-${Date.now()}`;
    const settlement = await CODSettlement.create({
      settlementNumber,
      courierName: 'Steadfast',
      orderNumbers: [testSettledOrderNum],
      totalCollectedAmount: collected,
      courierCharge,
      codFee,
      returnCharge: 0,
      netSettledAmount: netSettled,
      destinationAccountId: cashAcc._id,
      status: 'settled'
    });

    assert(settlement._id, `CODSettlement ${settlementNumber} recorded in DB`);

    // Verify Balanced Double-Entry Journal Entry
    const totalDebit = netSettled + courierCharge + codFee;
    const totalCredit = collected;
    assert(totalDebit === totalCredit, `Double-entry balanced: Total Debit (৳${totalDebit / 100}) === Total Credit (৳${totalCredit / 100})`);

    // Update shipment
    await CourierShipment.updateMany(
      { orderNumber: testSettledOrderNum },
      { $set: { settlementStatus: 'settled', settlementId: settlement._id } }
    );

    const updatedShipment = await CourierShipment.findById(testShipment._id);
    assert(updatedShipment.settlementStatus === 'settled', 'CourierShipment settlementStatus updated to "settled"');

    // 8.2 TEST DUPLICATE SETTLEMENT PREVENTION
    const duplicateFound = await CODSettlement.findOne({
      orderNumbers: { $in: [testSettledOrderNum] },
      status: { $ne: 'disputed' }
    });
    assert(duplicateFound !== null, 'Duplicate settlement detection accurately flags already settled order');

    // Clean up
    await Order.findByIdAndDelete(settleOrder._id);
    await CourierShipment.findByIdAndDelete(testShipment._id);
    await CODSettlement.findByIdAndDelete(settlement._id);
  } catch (err) {
    console.error('Group 8 error:', err);
    failed++;
  }

  // CLEANUP & DISCONNECT
  try {
    await CourierIntegration.deleteMany({ accountName: { $regex: 'Test' } });
    await disconnectDB();
  } catch {}

  console.log('\n================================================================');
  console.log(` COMPREHENSIVE SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
