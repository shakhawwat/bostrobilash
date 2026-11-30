const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: 'backend/.env' });

const { User } = require('../src/models');
const { connectDB } = require('../src/config/database');

function request(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 3002,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {}),
          ...headers
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          const cookies = res.headers['set-cookie'] || [];
          try {
            resolve({ status: res.statusCode, headers: res.headers, cookies, data: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, headers: res.headers, cookies, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

function parseCookie(cookies) {
  return cookies.map((c) => c.split(';')[0]).join('; ');
}

async function runStep10Tests() {
  console.log('--- Testing Step 10 Order Management & Tracking APIs ---');

  await connectDB();

  // Create isolated test admin
  const testAdminEmail = 'step10_admin@bostrobilash.com';
  const testAdminPassword = 'AdminPassword123!';

  await User.deleteOne({ email: testAdminEmail });
  const hash = await bcrypt.hash(testAdminPassword, 10);
  await User.create({
    name: 'অর্ডার পরীক্ষক',
    email: testAdminEmail,
    passwordHash: hash,
    role: 'admin',
    isActive: true
  });

  try {
    // 1. Public Order Tracking invalid credentials test
    const sampleTrackingRes = await request('POST', '/api/v1/orders/track', {
      orderNumber: 'INVALID_ORDER',
      phone: '01700000000'
    });
    console.log('1. Tracking with invalid credentials -> Status:', sampleTrackingRes.status, 'Generic error returned');
    if (sampleTrackingRes.status !== 404) {
      throw new Error('Expected 404 for invalid tracking credentials');
    }

    // 2. Admin Authentication & Session
    const csrfRes = await request('GET', '/api/v1/admin/auth/csrf');
    const csrfToken = csrfRes.data?.csrfToken || csrfRes.data?.data?.csrfToken;
    const initCookies = parseCookie(csrfRes.cookies);

    const loginRes = await request(
      'POST',
      '/api/v1/admin/auth/login',
      { email: testAdminEmail, password: testAdminPassword },
      { Cookie: initCookies, ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}) }
    );
    console.log('2. Admin Login -> Status:', loginRes.status);
    if (loginRes.status !== 200) {
      throw new Error('Admin login failed: ' + JSON.stringify(loginRes.data));
    }
    const sessionCookie = parseCookie(loginRes.cookies);
    const activeCsrf = loginRes.data?.csrfToken || loginRes.data?.data?.csrfToken || csrfToken;
    const authHeaders = { Cookie: sessionCookie, ...(activeCsrf ? { 'x-csrf-token': activeCsrf } : {}) };

    // 3. Admin Orders Listing & Filters
    const ordersListRes = await request('GET', '/api/v1/admin/orders?page=1&limit=5', null, authHeaders);
    console.log('3. GET /api/v1/admin/orders -> Status:', ordersListRes.status, 'Total orders:', ordersListRes.data?.data?.pagination?.total);
    if (ordersListRes.status !== 200 || !Array.isArray(ordersListRes.data?.data?.orders)) {
      throw new Error('Failed to list orders');
    }

    const testOrder = ordersListRes.data.data.orders[0];
    if (!testOrder) {
      throw new Error('No test orders found in database to test lifecycle');
    }
    const orderId = testOrder._id;
    const orderNumber = testOrder.orderNumber;
    const customerPhone = testOrder.customerPhone;
    console.log('   Working with Order:', orderNumber, 'Status:', testOrder.orderStatus);

    // 4. Test Public Tracking with REAL Order
    const validTrackingRes = await request('POST', '/api/v1/orders/track', {
      orderNumber,
      phone: customerPhone
    });
    console.log('4. POST /api/v1/orders/track (Valid) -> Status:', validTrackingRes.status, 'Masked Phone:', validTrackingRes.data?.data?.customerPhoneMasked);
    if (validTrackingRes.status !== 200 || !validTrackingRes.data?.data?.customerPhoneMasked.includes('****')) {
      throw new Error('Valid order tracking failed or phone was not masked');
    }

    // 5. Admin Order Details
    const orderDetailRes = await request('GET', `/api/v1/admin/orders/${orderId}`, null, authHeaders);
    console.log('5. GET /api/v1/admin/orders/:id -> Status:', orderDetailRes.status, 'Items:', orderDetailRes.data?.data?.items?.length);
    if (orderDetailRes.status !== 200) throw new Error('Order details failed');

    // 6. Test Controlled Status Transition:
    const currentStatus = orderDetailRes.data.data.orderStatus;
    console.log('   Current order status:', currentStatus);

    // Test invalid transition rejection
    const invalidTransitionRes = await request(
      'PATCH',
      `/api/v1/admin/orders/${orderId}/status`,
      { status: 'delivered' },
      authHeaders
    );
    if (currentStatus === 'pending' || currentStatus === 'confirmed') {
      console.log('6. Invalid transition to delivered -> Status:', invalidTransitionRes.status, '(Correctly rejected with 400)');
      if (invalidTransitionRes.status !== 400) throw new Error('Invalid transition was not rejected');
    }

    // Valid transition (e.g. pending -> confirmed)
    if (currentStatus === 'pending') {
      const confirmRes = await request(
        'PATCH',
        `/api/v1/admin/orders/${orderId}/status`,
        { status: 'confirmed', note: 'Customer verified via phone call' },
        authHeaders
      );
      console.log('   Valid transition to confirmed -> Status:', confirmRes.status, 'New status:', confirmRes.data?.data?.orderStatus);
      if (confirmRes.status !== 200 || confirmRes.data?.data?.orderStatus !== 'confirmed') {
        throw new Error('Confirm order failed');
      }
    }

    // 7. Add Internal Admin Note
    const addNoteRes = await request(
      'PATCH',
      `/api/v1/admin/orders/${orderId}/notes`,
      { note: 'Test private note by Admin' },
      authHeaders
    );
    console.log('7. PATCH /api/v1/admin/orders/:id/notes -> Status:', addNoteRes.status, 'Notes count:', addNoteRes.data?.data?.length);
    if (addNoteRes.status !== 200) throw new Error('Admin note addition failed');

    // 8. Update Payment Status
    const paymentRes = await request(
      'PATCH',
      `/api/v1/admin/orders/${orderId}/payment`,
      { paymentStatus: 'paid', note: 'Cash collected upon delivery test' },
      authHeaders
    );
    console.log('8. PATCH /api/v1/admin/orders/:id/payment -> Status:', paymentRes.status, 'Payment status:', paymentRes.data?.data?.paymentStatus);
    if (paymentRes.status !== 200 || paymentRes.data?.data?.paymentStatus !== 'paid') {
      throw new Error('Payment status update failed');
    }

    // 9. Customer Records APIs
    const customersRes = await request('GET', '/api/v1/admin/customers', null, authHeaders);
    console.log('9. GET /api/v1/admin/customers -> Status:', customersRes.status, 'Count:', customersRes.data?.data?.customers?.length);
    if (customersRes.status !== 200 || !Array.isArray(customersRes.data?.data?.customers)) {
      throw new Error('Customers listing failed');
    }

    const customerOrdersRes = await request('GET', `/api/v1/admin/customers/${customerPhone}/orders`, null, authHeaders);
    console.log('   GET /api/v1/admin/customers/:phone/orders -> Status:', customerOrdersRes.status, 'Orders:', customerOrdersRes.data?.data?.length);
    if (customerOrdersRes.status !== 200) throw new Error('Customer orders history failed');

    // 10. Printable Invoice HTML
    const invoiceRes = await request('GET', `/api/v1/admin/orders/${orderId}/invoice`, null, authHeaders);
    console.log('10. GET /api/v1/admin/orders/:id/invoice -> Status:', invoiceRes.status, 'Content length:', invoiceRes.raw?.length);
    if (invoiceRes.status !== 200 || !invoiceRes.raw?.includes('বস্ত্রবিলাস')) {
      throw new Error('Invoice generation failed');
    }

    // 11. CSV Export
    const csvRes = await request('GET', '/api/v1/admin/orders/export', null, authHeaders);
    console.log('11. GET /api/v1/admin/orders/export -> Status:', csvRes.status, 'Content-Type:', csvRes.headers['content-type']);
    if (csvRes.status !== 200 || !csvRes.headers['content-type']?.includes('text/csv')) {
      throw new Error('CSV export failed');
    }

    // 12. Real Dashboard Statistics
    const dashRes = await request('GET', '/api/v1/admin/dashboard', null, authHeaders);
    const bizOverview = dashRes.data?.data?.businessOverview;
    console.log('12. GET /api/v1/admin/dashboard -> Status:', dashRes.status, 'Total Orders:', bizOverview?.totalOrders?.count);
    if (dashRes.status !== 200 || !bizOverview?.totalOrders?.available) {
      throw new Error('Dashboard stats integration failed');
    }

    console.log('\n--- ALL STEP 10 BACKEND VERIFICATION TESTS PASSED SUCCESSFULLY! ---');
  } finally {
    // Cleanup temporary test admin
    await User.deleteOne({ email: testAdminEmail });
    await mongoose.disconnect();
  }
}

runStep10Tests().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
