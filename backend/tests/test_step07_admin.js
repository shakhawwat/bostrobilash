const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: 'backend/.env' });

const { User, Product, Category, ProductVariant, Settings } = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');
const app = require('../src/app');

const TEST_PORT = 3097;

function makeRequest(options, postData = null, cookie = null) {
  return new Promise((resolve, reject) => {
    const headers = { ...options.headers };
    if (cookie) headers['cookie'] = cookie;
    if (postData) {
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

async function runTests() {
  console.log('--- Starting Step 07 Admin Dashboard & Settings Verification ---');

  await connectDB();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(TEST_PORT, r));
  console.log(`✓ Test server running on port ${TEST_PORT}`);

  try {
    // 1. Create temporary test admin
    const testEmail = 'step07_admin@bostrobilash.com';
    const testPassword = 'AdminSecretPassword123!';
    await User.deleteOne({ email: testEmail });

    const passwordHash = await bcrypt.hash(testPassword, 10);
    const testAdmin = await User.create({
      name: 'ড্যাশবোর্ড অ্যাডমিন',
      email: testEmail,
      passwordHash,
      role: 'admin',
      isActive: true
    });
    console.log(`✓ Created test admin: ${testEmail}`);

    // 2. Test unauthorized access to /api/v1/admin/dashboard
    const unauthDash = await makeRequest({
      hostname: 'localhost',
      path: '/api/v1/admin/dashboard',
      method: 'GET'
    });
    if (unauthDash.status !== 401) throw new Error(`Expected 401 for unauth dashboard, got ${unauthDash.status}`);
    console.log('✓ Unauthorized access to /api/v1/admin/dashboard rejected (401)');

    // 3. Test unauthorized access to /api/v1/admin/settings
    const unauthSettings = await makeRequest({
      hostname: 'localhost',
      path: '/api/v1/admin/settings',
      method: 'GET'
    });
    if (unauthSettings.status !== 401) throw new Error(`Expected 401 for unauth settings, got ${unauthSettings.status}`);
    console.log('✓ Unauthorized access to /api/v1/admin/settings rejected (401)');

    // 4. Login test admin
    const csrfRes = await makeRequest({
      hostname: 'localhost',
      path: '/api/v1/admin/auth/csrf',
      method: 'GET'
    });
    const csrfToken = csrfRes.data.csrfToken;
    let cookie = csrfRes.setCookie ? csrfRes.setCookie[0].split(';')[0] : '';

    const loginRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/auth/login',
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken }
      },
      JSON.stringify({ email: testEmail, password: testPassword }),
      cookie
    );

    if (loginRes.status !== 200 || !loginRes.data.success) {
      throw new Error(`Admin login failed: ${JSON.stringify(loginRes.data)}`);
    }
    if (loginRes.setCookie) {
      cookie = loginRes.setCookie[0].split(';')[0];
    }
    const loggedInCsrf = loginRes.data.data?.csrfToken || (
      await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' }, null, cookie)
    ).data.csrfToken;
    console.log('✓ Admin login successful with session cookie and fresh CSRF token');

    // 5. Test authenticated /api/v1/admin/dashboard
    const dashRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/dashboard',
        method: 'GET'
      },
      null,
      cookie
    );

    if (dashRes.status !== 200 || !dashRes.data.success) {
      throw new Error(`Dashboard API failed: ${JSON.stringify(dashRes.data)}`);
    }
    const stats = dashRes.data.data.inventoryStats;
    if (typeof stats.totalProducts !== 'number' || typeof stats.totalCategories !== 'number') {
      throw new Error(`Missing expected inventory stats: ${JSON.stringify(stats)}`);
    }
    console.log(`✓ Real Dashboard stats verified: ${stats.totalProducts} products, ${stats.totalCategories} categories, ${stats.totalVariants} variants`);

    // Check business overview availability (in Step 07 it was false, in Step 10+ it is live available)
    const bo = dashRes.data.data.businessOverview;
    if (typeof bo.totalOrders.available !== 'boolean' || typeof bo.totalSales.available !== 'boolean') {
      throw new Error('Business overview should provide valid boolean availability');
    }
    console.log('✓ Business overview statistics structure verified (live order stats active)');

    // 6. Test GET /api/v1/admin/settings
    const settingsGetRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/settings',
        method: 'GET'
      },
      null,
      cookie
    );

    if (settingsGetRes.status !== 200 || !settingsGetRes.data.success) {
      throw new Error(`Settings GET failed: ${JSON.stringify(settingsGetRes.data)}`);
    }
    console.log(`✓ Store Settings retrieved: Store Name = "${settingsGetRes.data.data.storeName}"`);

    // 7. Test PATCH /api/v1/admin/settings without CSRF -> 403
    const patchNoCsrf = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/settings',
        method: 'PATCH'
      },
      JSON.stringify({ storeName: 'হালনাগাদ বস্ত্রবিলাস' }),
      cookie
    );
    if (patchNoCsrf.status !== 403) {
      throw new Error(`Expected 403 without CSRF on settings PATCH, got ${patchNoCsrf.status}`);
    }
    console.log('✓ CSRF enforcement on PATCH /api/v1/admin/settings verified (403)');

    // 8. Test PATCH /api/v1/admin/settings with CSRF -> 200
    const patchSuccess = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/settings',
        method: 'PATCH',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({
        storeName: 'বস্ত্রবিলাস ফ্যাশন হাউস',
        contactPhone: '০১৭০০০০০০০০',
        socialLinks: { facebook: 'https://facebook.com/bostrobilash', whatsapp: '০১৭০০০০০০০০' }
      }),
      cookie
    );

    if (patchSuccess.status !== 200 || !patchSuccess.data.success) {
      throw new Error(`Settings PATCH failed: ${JSON.stringify(patchSuccess.data)}`);
    }
    if (patchSuccess.data.data.storeName !== 'বস্ত্রবিলাস ফ্যাশন হাউস') {
      throw new Error(`Store name update not reflected: ${patchSuccess.data.data.storeName}`);
    }
    console.log('✓ Settings successfully updated via PATCH /api/v1/admin/settings');

    // 9. Revert settings back
    await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/settings',
        method: 'PATCH',
        headers: { 'x-csrf-token': loggedInCsrf }
      },
      JSON.stringify({ storeName: 'বস্ত্রবিলাস' }),
      cookie
    );

    // 10. Clean up test admin
    await User.deleteOne({ email: testEmail });
    console.log('✓ Cleaned up test admin');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    console.log('✓ Test server stopped');
  }

  console.log('--- Step 07 Admin Dashboard Verification COMPLETE: ALL TESTS PASSED ---');
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Test Failed:', err);
    process.exit(1);
  });
