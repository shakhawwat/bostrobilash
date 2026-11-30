/**
 * Test Suite: Meta Pixel & Conversions API Management System
 * Bostrobilash Platform
 */
const http = require('http');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(body); } catch (e) { json = { raw: body }; }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log('================================================================');
  console.log('   BOSTROBILASH META TRACKING & ANALYTICS TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Public Endpoint Check
  console.log('--- 1. Public Tracking Endpoint ---');
  const pubRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/public',
    method: 'GET'
  });
  assert(pubRes.status === 200, 'Public tracking endpoint returns HTTP 200');
  assert(pubRes.body.data && typeof pubRes.body.data.enabled === 'boolean', 'Returns clean public configuration');
  assert(pubRes.body.data.encryptedAccessToken === undefined, 'Encrypted access token is NEVER exposed publicly');

  // 2. Client Browser Event Logging
  console.log('\n--- 2. Client Browser Event Ingestion ---');
  const testEventId = `ev_test_${Date.now()}`;
  const logRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/log-event',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    eventName: 'PageView',
    eventId: testEventId,
    eventSourceUrl: 'https://bostrobilash.online/'
  });
  assert(logRes.status === 200, 'Client browser event successfully ingested');

  // 3. Admin Authentication & Role Protection
  console.log('\n--- 3. Admin Authentication & Role Protection ---');
  // Attempt unauthorized access
  const unauthRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/admin/settings',
    method: 'GET'
  });
  assert(unauthRes.status === 401, 'Unauthorized request blocked with HTTP 401');

  // Get initial CSRF Token
  const csrfRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/admin/auth/csrf',
    method: 'GET'
  });
  const initialCsrf = csrfRes.body?.csrfToken || csrfRes.body?.data?.csrfToken;
  const initCookie = csrfRes.headers['set-cookie'] ? csrfRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ') : '';
  assert(Boolean(initialCsrf), 'Initial CSRF token successfully retrieved');

  // Login as Super Admin
  const loginRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/admin/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: initCookie,
      'X-CSRF-Token': initialCsrf
    }
  }, {
    email: 'admin@bostrobilash.online',
    password: 'AdminPassword123!'
  });
  assert(loginRes.status === 200, 'Admin login successful');

  const sessionCookie = loginRes.headers['set-cookie']
    ? loginRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ')
    : initCookie;

  // Refresh CSRF Token with authenticated session cookie
  const authCsrfRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/admin/auth/csrf',
    method: 'GET',
    headers: { Cookie: sessionCookie }
  });
  const authCsrfToken = authCsrfRes.body?.csrfToken || authCsrfRes.body?.data?.csrfToken;
  assert(Boolean(authCsrfToken), 'Authenticated session CSRF token retrieved');

  // 4. Fetch Admin Tracking Settings
  console.log('\n--- 4. Admin Settings Retrieval ---');
  const adminSettingsRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/admin/settings',
    method: 'GET',
    headers: { Cookie: sessionCookie }
  });
  assert(adminSettingsRes.status === 200, 'Admin tracking settings loaded successfully');
  assert(adminSettingsRes.body.data && adminSettingsRes.body.data.encryptedAccessToken === undefined, 'Secret token is masked/never returned');

  // 5. Update Tracking Configuration & Validation
  console.log('\n--- 5. Settings Validation & Update ---');
  // Test invalid pixel ID validation
  const invalidPixelRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/admin/settings',
    method: 'PUT',
    headers: {
      Cookie: sessionCookie,
      'X-CSRF-Token': authCsrfToken,
      'Content-Type': 'application/json'
    }
  }, {
    pixelEnabled: true,
    pixelId: 'abc12' // invalid non-numeric
  });
  assert(invalidPixelRes.status === 400, 'Invalid Pixel ID rejected with HTTP 400 validation error');

  // Update with valid configuration
  const validPixelId = '123456789012345';
  const updateRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/admin/settings',
    method: 'PUT',
    headers: {
      Cookie: sessionCookie,
      'X-CSRF-Token': authCsrfToken,
      'Content-Type': 'application/json'
    }
  }, {
    pixelEnabled: true,
    pixelId: validPixelId,
    domain: 'bostrobilash.online',
    eventTracking: {
      pageView: true,
      viewContent: true,
      search: true,
      addToCart: true,
      addToWishlist: true,
      initiateCheckout: true,
      purchase: true,
      contact: true
    },
    capiEnabled: false,
    purchaseStrategy: 'order_created',
    requireConsent: false,
    accessToken: 'EAAB_test_mock_secret_token_123456'
  });
  assert(updateRes.status === 200, 'Valid tracking settings saved successfully');
  assert(updateRes.body.data?.hasAccessToken === true, 'Access token encrypted and saved securely');

  // 6. Verify Public Configuration Reflection
  console.log('\n--- 6. Public Configuration Reflection ---');
  const updatedPubRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/public',
    method: 'GET'
  });
  assert(updatedPubRes.body.data?.enabled === true, 'Meta Pixel enabled reflected publicly');
  assert(updatedPubRes.body.data?.pixelId === validPixelId, 'Meta Pixel ID reflected publicly');

  // 7. Event Overview & Aggregation Stats
  console.log('\n--- 7. Overview Statistics Aggregation ---');
  const statsRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/admin/stats?range=30d',
    method: 'GET',
    headers: { Cookie: sessionCookie }
  });
  assert(statsRes.status === 200, 'Admin tracking stats loaded successfully');
  assert(statsRes.body.data?.browserTotal >= 1, 'Browser events count recorded in aggregation');

  // 8. Event Transmission Logs & Pagination
  console.log('\n--- 8. Event Transmission Logs & Audit Trail ---');
  const logsRes = await request({
    hostname: 'localhost',
    port: 3002,
    path: '/api/v1/tracking/admin/logs?page=1&limit=10',
    method: 'GET',
    headers: { Cookie: sessionCookie }
  });
  assert(logsRes.status === 200, 'Tracking event logs fetched successfully');
  assert(Array.isArray(logsRes.body.data), 'Event logs returned as array');
  assert(logsRes.body.data.some(l => l.eventId === testEventId), 'Ingested test event found in transmission logs');

  console.log('\n================================================================');
  console.log(`TOTAL PASSED: ${passed} | TOTAL FAILED: ${failed}`);
  console.log('================================================================');

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Test suite runner failed:', err);
  process.exit(1);
});
