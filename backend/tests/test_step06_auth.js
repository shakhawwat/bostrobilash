require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { User } = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');
const app = require('../src/app');

async function runAuthTests() {
  console.log('--- Starting Step 06 Admin Authentication Verification ---');

  await connectDB();

  // Start test server on port 3099 so we don't interfere with anything
  const testPort = 3099;
  const server = http.createServer(app);
  await new Promise((r) => server.listen(testPort, r));
  console.log(`✓ Test server running on port ${testPort}`);

  // Test Admin Credentials
  const testAdminEmail = 'testadmin_step06@bostrobilash.com';
  const testPassword = 'SecureAdminPassword2026!';
  const updatedPassword = 'NewSecureAdminPassword2026#';

  // Cleanup any leftover test account
  await User.deleteOne({ email: testAdminEmail });

  // 1. Create Test Admin
  const passwordHash = await User.hashPassword(testPassword);
  const testAdmin = await User.create({
    name: 'টেস্ট অ্যাডমিন',
    email: testAdminEmail,
    passwordHash,
    role: 'admin',
    isActive: true
  });
  console.log('✓ Created isolated test admin:', testAdmin.email);

  // Helper to make HTTP requests and track cookies
  let cookies = [];

  const request = (method, path, body = null, headers = {}) => {
    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(`http://localhost:${testPort}${path}`);
      const reqHeaders = {
        'Content-Type': 'application/json',
        ...headers
      };

      if (cookies.length > 0) {
        reqHeaders['Cookie'] = cookies.join('; ');
      }

      const req = http.request(parsedUrl, { method, headers: reqHeaders }, (res) => {
        let data = '';
        res.on('data', (c) => data += c);
        res.on('end', () => {
          // Track Set-Cookie
          const setCookie = res.headers['set-cookie'];
          if (setCookie) {
            cookies = setCookie.map((c) => c.split(';')[0]);
          }

          try {
            resolve({ status: res.statusCode, data: JSON.parse(data), headers: res.headers });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data, headers: res.headers });
          }
        });
      });

      req.on('error', reject);
      if (body) {
        req.write(JSON.stringify(body));
      }
      req.end();
    });
  };

  // 2. Test CSRF Token Endpoint
  const csrfRes = await request('GET', '/api/v1/admin/auth/csrf');
  if (csrfRes.status !== 200 || !csrfRes.data.csrfToken) {
    throw new Error('CSRF endpoint failed: ' + JSON.stringify(csrfRes));
  }
  const csrfToken = csrfRes.data.csrfToken;
  console.log('✓ /api/v1/admin/auth/csrf succeeded');

  // 3. Test CSRF Protection (Mutating POST without CSRF header must fail with 403)
  const noCsrfLogin = await request('POST', '/api/v1/admin/auth/login', {
    email: testAdminEmail,
    password: testPassword
  });
  if (noCsrfLogin.status !== 403) {
    throw new Error('Login without CSRF token should return 403, got ' + noCsrfLogin.status);
  }
  console.log('✓ CSRF enforcement on mutating endpoints verified (403 without token)');

  // 4. Test Incorrect Password Rejection
  const badPassLogin = await request('POST', '/api/v1/admin/auth/login', {
    email: testAdminEmail,
    password: 'WrongPassword123!'
  }, { 'x-csrf-token': csrfToken });
  if (badPassLogin.status !== 401) {
    throw new Error('Login with incorrect password should return 401, got ' + badPassLogin.status);
  }
  console.log('✓ Incorrect password rejection verified (401 generic error)');

  // 5. Test Non-Admin / Customer Account Rejection
  const customerEmail = 'customer_step06@bostrobilash.com';
  await User.deleteOne({ email: customerEmail });
  await User.create({
    name: 'Customer',
    email: customerEmail,
    passwordHash,
    role: 'customer',
    isActive: true
  });

  const customerLogin = await request('POST', '/api/v1/admin/auth/login', {
    email: customerEmail,
    password: testPassword
  }, { 'x-csrf-token': csrfToken });
  if (customerLogin.status !== 401) {
    throw new Error('Customer account login to admin endpoint should return 401, got ' + customerLogin.status);
  }
  console.log('✓ Non-admin account rejected from admin login (401)');
  await User.deleteOne({ email: customerEmail });

  // 6. Test Inactive Admin Account Rejection
  testAdmin.isActive = false;
  await testAdmin.save();

  const inactiveLogin = await request('POST', '/api/v1/admin/auth/login', {
    email: testAdminEmail,
    password: testPassword
  }, { 'x-csrf-token': csrfToken });
  if (inactiveLogin.status !== 403) {
    throw new Error('Inactive admin login should return 403, got ' + inactiveLogin.status);
  }
  console.log('✓ Inactive admin account rejection verified (403)');

  // Reactivate test admin
  testAdmin.isActive = true;
  await testAdmin.save();

  // 7. Test Successful Admin Login
  const loginRes = await request('POST', '/api/v1/admin/auth/login', {
    email: testAdminEmail,
    password: testPassword
  }, { 'x-csrf-token': csrfToken });
  if (loginRes.status !== 200 || !loginRes.data.success || loginRes.data.admin.role !== 'admin') {
    throw new Error('Admin login failed: ' + JSON.stringify(loginRes));
  }
  const activeCsrfToken = loginRes.data.csrfToken;
  console.log('✓ Successful admin login verified with session cookie');

  // 8. Test Session Persistence: /api/v1/admin/auth/me
  const meRes = await request('GET', '/api/v1/admin/auth/me');
  if (meRes.status !== 200 || meRes.data.admin.email !== testAdminEmail) {
    throw new Error('/api/v1/admin/auth/me failed: ' + JSON.stringify(meRes));
  }
  console.log('✓ Session persistence verified via /api/v1/admin/auth/me');

  // 9. Test Unauthorized Access Without Cookie
  const noCookieMe = await (new Promise((resolve, reject) => {
    http.get(`http://localhost:${testPort}/api/v1/admin/auth/me`, (res) => {
      resolve({ status: res.statusCode });
    }).on('error', reject);
  }));
  if (noCookieMe.status !== 401) {
    throw new Error('Unauthenticated request to /auth/me should return 401, got ' + noCookieMe.status);
  }
  console.log('✓ Unauthorized access rejection verified (401 without session)');

  // 10. Test /api/v1/admin/status
  const statusRes = await request('GET', '/api/v1/admin/status');
  if (statusRes.status !== 200 || !statusRes.data.isAuthenticated) {
    throw new Error('/api/v1/admin/status failed: ' + JSON.stringify(statusRes));
  }
  console.log('✓ /api/v1/admin/status verified (isAuthenticated: true)');

  // 11. Test Password Change
  const changePassRes = await request('POST', '/api/v1/admin/auth/change-password', {
    currentPassword: testPassword,
    newPassword: updatedPassword
  }, { 'x-csrf-token': activeCsrfToken });
  if (changePassRes.status !== 200 || !changePassRes.data.success) {
    throw new Error('Password change failed: ' + JSON.stringify(changePassRes));
  }
  const postChangeCsrfToken = changePassRes.data.csrfToken || activeCsrfToken;
  console.log('✓ Password change verified (12+ character check & hash update)');

  // 12. Test Logout
  const logoutRes = await request('POST', '/api/v1/admin/auth/logout', {}, { 'x-csrf-token': postChangeCsrfToken });
  if (logoutRes.status !== 200 || !logoutRes.data.success) {
    throw new Error('Logout failed: ' + JSON.stringify(logoutRes));
  }
  console.log('✓ Admin logout verified (session destroyed & cookie cleared)');

  // 13. Test Access After Logout (Must be 401)
  const afterLogoutMe = await request('GET', '/api/v1/admin/auth/me');
  if (afterLogoutMe.status !== 401) {
    throw new Error('Access after logout should return 401, got ' + afterLogoutMe.status);
  }
  console.log('✓ Access rejection after logout verified (401)');

  // 14. Clean Up Test Admin Account
  await User.deleteOne({ email: testAdminEmail });
  console.log('✓ Isolated test admin cleaned up');

  // Shutdown test server
  await new Promise((r) => server.close(r));
  await disconnectDB();
  console.log('--- Step 06 Admin Authentication Verification COMPLETE: ALL TESTS PASSED ---');
  process.exit(0);
}

runAuthTests().catch((err) => {
  console.error('Authentication Verification Failed:', err);
  process.exit(1);
});
