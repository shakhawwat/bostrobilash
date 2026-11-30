const http = require('http');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: 'backend/.env' });

const { User, Product, Category, ProductVariant, Banner, InventoryMovement } = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');
const app = require('../src/app');

const TEST_PORT = 3096;

function makeRequest(options, postData = null, cookie = null) {
  return new Promise((resolve, reject) => {
    const headers = { ...options.headers };
    if (cookie) headers['cookie'] = cookie;
    if (postData && typeof postData === 'string') {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request({ ...options, port: TEST_PORT, headers }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let setCookie = res.headers['set-cookie'];
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({ status: res.statusCode, data: json, setCookie, rawHeaders: res.headers });
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runStep08Tests() {
  console.log('--- Starting Step 08 Product, Category & Inventory Verification ---');

  await connectDB();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(TEST_PORT, r));
  console.log(`✓ Test server running on port ${TEST_PORT}`);

  const testEmail = 'step08_tester@bostrobilash.com';
  const testPassword = 'SecureAdminSecret2026!';

  try {
    // 1. Create temporary admin
    await User.deleteOne({ email: testEmail });
    const passwordHash = await bcrypt.hash(testPassword, 10);
    await User.create({
      name: 'ম্যানেজমেন্ট পরীক্ষক',
      email: testEmail,
      passwordHash,
      role: 'admin',
      isActive: true
    });

    // 2. Login & CSRF
    const csrfRes = await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' });
    let cookie = csrfRes.setCookie ? csrfRes.setCookie[0].split(';')[0] : '';

    const loginRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/auth/login',
        method: 'POST',
        headers: { 'x-csrf-token': csrfRes.data.csrfToken }
      },
      JSON.stringify({ email: testEmail, password: testPassword }),
      cookie
    );

    if (loginRes.setCookie) cookie = loginRes.setCookie[0].split(';')[0];
    const loggedInCsrf = loginRes.data.data?.csrfToken || (
      await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' }, null, cookie)
    ).data.csrfToken;
    console.log('✓ Admin login and CSRF session established');

    // 3. Category CRUD Tests
    console.log('Testing Category Management...');
    const createCatRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/categories',
        method: 'POST',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({ name: 'টেস্ট ক্যাটাগরি', slug: 'test-category', description: 'টেস্ট বিবরণ' }),
      cookie
    );
    if (createCatRes.status !== 201) throw new Error('Category creation failed: ' + JSON.stringify(createCatRes));
    const testCatId = createCatRes.data.data._id;
    console.log('✓ Category created: ' + testCatId);

    // Update Category
    const updateCatRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/categories/${testCatId}`,
        method: 'PATCH',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({ name: 'আপডেটেড টেস্ট ক্যাটাগরি' }),
      cookie
    );
    if (updateCatRes.status !== 200) throw new Error('Category update failed');
    console.log('✓ Category update verified');

    // 4. Product CRUD Tests
    console.log('Testing Product Management...');
    const createProdRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/products',
        method: 'POST',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({
        name: 'টেস্ট ঢাকাই জামদানি',
        sku: 'TEST-JAM-001',
        categoryId: testCatId,
        productType: 'ready-made',
        regularPrice: 2500, // 2500 BDT -> 250000 poisha
        salePrice: 2200,    // 2200 BDT -> 220000 poisha
        purchaseCost: 1500, // 1500 BDT -> 150000 poisha
        description: 'টেস্ট জামদানি শাড়ি',
        status: 'active',
        variants: [
          { sku: 'TEST-JAM-001-RED', size: '১২ হাত', color: 'লাল', stock: 10, isActive: true },
          { sku: 'TEST-JAM-001-BLU', size: '১২ হাত', color: 'নীল', stock: 5, isActive: true }
        ]
      }),
      cookie
    );
    if (createProdRes.status !== 201) throw new Error('Product creation failed: ' + JSON.stringify(createProdRes));
    const testProdId = createProdRes.data.data._id;
    const testVariantId = createProdRes.data.data.variants[0]._id;
    if (createProdRes.data.data.regularPrice !== 250000) {
      throw new Error('Price was not safely converted to poisha: ' + createProdRes.data.data.regularPrice);
    }
    console.log('✓ Product created with poisha pricing & variants');

    // Safe Category Deletion Guard: Should reject deleting category because it has products!
    const deleteCatBlocked = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/categories/${testCatId}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      null,
      cookie
    );
    if (deleteCatBlocked.status !== 400) {
      throw new Error('Category deletion should be blocked when products exist, got: ' + deleteCatBlocked.status);
    }
    console.log('✓ Safe Category Deletion guard verified (rejected deletion of non-empty category)');

    // Duplicate Product
    const dupRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${testProdId}/duplicate`,
        method: 'POST',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      null,
      cookie
    );
    if (dupRes.status !== 201 || dupRes.data.data.status !== 'draft') {
      throw new Error('Product duplication failed: ' + JSON.stringify(dupRes));
    }
    const dupProdId = dupRes.data.data._id;
    console.log('✓ Product duplicate as draft verified');

    // Archive Product (DELETE by default archives)
    const archiveRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${dupProdId}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      null,
      cookie
    );
    if (archiveRes.status !== 200) throw new Error('Product archiving failed');
    const checkArchived = await Product.findById(dupProdId);
    if (checkArchived.status !== 'archived') throw new Error('Product status is not archived');
    console.log('✓ Product safe archive on DELETE verified');

    // 5. Inventory Management Tests
    console.log('Testing Inventory Management...');
    // Decrease stock by 3
    const adjRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/inventory/adjust',
        method: 'PATCH',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({
        variantId: testVariantId,
        adjustment: -3,
        reason: 'টেস্ট স্টক হ্রাস'
      }),
      cookie
    );
    if (adjRes.status !== 200 || adjRes.data.data.newStock !== 7) {
      throw new Error('Stock adjustment failed: ' + JSON.stringify(adjRes));
    }
    console.log('✓ Stock decreased atomically (10 -> 7)');

    // Reject Negative Stock
    const negStockRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/inventory/adjust',
        method: 'PATCH',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({
        variantId: testVariantId,
        adjustment: -20, // would drop below 0
        reason: 'অতিরিক্ত হ্রাস চেষ্টা'
      }),
      cookie
    );
    if (negStockRes.status !== 400) {
      throw new Error('Expected 400 for negative stock, got: ' + negStockRes.status);
    }
    console.log('✓ Negative stock guard verified (400 rejected)');

    // Verify Inventory Movement history logged
    const histRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/inventory/history?variantId=${testVariantId}`,
        method: 'GET'
      },
      null,
      cookie
    );
    if (histRes.status !== 200 || histRes.data.data.length === 0) {
      throw new Error('Inventory movement history was not logged');
    }
    console.log('✓ InventoryMovement history entry verified');

    // 6. Banner Management Tests
    console.log('Testing Banner Management...');
    const bannerRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/banners',
        method: 'POST',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({
        title: 'টেস্ট ব্যানার',
        subtitle: 'টেস্ট সাবটাইটেল',
        image: '/product/saree.png',
        targetUrl: '/shop',
        isActive: true
      }),
      cookie
    );
    if (bannerRes.status !== 201) throw new Error('Banner creation failed: ' + JSON.stringify(bannerRes));
    const testBannerId = bannerRes.data.data._id;
    console.log('✓ Banner created: ' + testBannerId);

    // Unsafe URL rejection on banner
    const unsafeBannerRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/banners',
        method: 'POST',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({
        title: 'খারাপ ব্যানার',
        image: '/product/saree.png',
        targetUrl: 'javascript:alert(1)'
      }),
      cookie
    );
    if (unsafeBannerRes.status !== 400) throw new Error('Unsafe URL should be rejected');
    console.log('✓ Unsafe banner URL rejected (400)');

    // Cleanup test records
    await Banner.findByIdAndDelete(testBannerId);
    await Product.findByIdAndDelete(testProdId);
    await Product.findByIdAndDelete(dupProdId);
    await ProductVariant.deleteMany({ productId: { $in: [testProdId, dupProdId] } });
    await InventoryMovement.deleteMany({ productId: testProdId });
    await Category.findByIdAndDelete(testCatId);
    await User.deleteOne({ email: testEmail });
    console.log('✓ Isolated test records cleaned up cleanly');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    console.log('✓ Test server stopped');
  }

  console.log('--- Step 08 Product, Category & Inventory Verification COMPLETE: ALL TESTS PASSED ---');
}

runStep08Tests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Test Failed:', err);
    process.exit(1);
  });
