const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: 'backend/.env' });

const { User, DeliveryZone, Order } = require('../src/models');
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

async function runStep11Tests() {
  console.log('--- Testing Step 11 COD Only, Delivery & Order Memo APIs ---');

  await connectDB();

  // Create isolated test admin
  const testAdminEmail = 'step11_admin@bostrobilash.com';
  const testAdminPassword = 'AdminPassword123!';

  await User.deleteOne({ email: testAdminEmail });
  const hash = await bcrypt.hash(testAdminPassword, 10);
  await User.create({
    name: 'ডেলিভারি পরীক্ষক',
    email: testAdminEmail,
    passwordHash: hash,
    role: 'admin',
    isActive: true
  });

  try {
    // 1. Rejection of unsupported payment methods (e.g. bkash / online)
    const rejectPaymentRes = await request('POST', '/api/v1/orders', {
      paymentMethod: 'bkash',
      customerName: 'টেস্ট কাস্টমার',
      customerPhone: '01711112222'
    });
    console.log('1. Non-COD payment rejection -> Status:', rejectPaymentRes.status, 'Message:', rejectPaymentRes.data?.message);
    if (rejectPaymentRes.status !== 400 || !rejectPaymentRes.data?.message?.includes('ক্যাশ অন ডেলিভারি')) {
      throw new Error('Expected 400 rejection for non-COD payment method');
    }

    // 2. Admin Login & Session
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
    if (loginRes.status !== 200) throw new Error('Admin login failed');

    const sessionCookie = parseCookie(loginRes.cookies);
    const activeCsrf = loginRes.data?.csrfToken || loginRes.data?.data?.csrfToken || csrfToken;
    const authHeaders = { Cookie: sessionCookie, ...(activeCsrf ? { 'x-csrf-token': activeCsrf } : {}) };

    // 3. Admin Delivery Zones CRUD
    const createZoneRes = await request(
      'POST',
      '/api/v1/admin/delivery-zones',
      {
        name: 'চট্টগ্রাম মেট্রো',
        code: 'CTG_METRO_' + Date.now(),
        deliveryCharge: 12000,
        estimatedDelivery: '২-৪ দিন',
        coveredAreas: 'চট্টগ্রাম শহর'
      },
      authHeaders
    );
    console.log('3. POST /api/v1/admin/delivery-zones -> Status:', createZoneRes.status, 'Zone ID:', createZoneRes.data?.data?._id);
    if (createZoneRes.status !== 201) throw new Error('Failed to create delivery zone: ' + JSON.stringify(createZoneRes.data));
    const createdZoneId = createZoneRes.data.data._id;

    // Update Zone
    const updateZoneRes = await request(
      'PATCH',
      `/api/v1/admin/delivery-zones/${createdZoneId}`,
      { deliveryCharge: 13000 },
      authHeaders
    );
    console.log('   PATCH /api/v1/admin/delivery-zones/:id -> Status:', updateZoneRes.status, 'Updated charge:', updateZoneRes.data?.data?.deliveryCharge);
    if (updateZoneRes.status !== 200 || updateZoneRes.data.data.deliveryCharge !== 13000) {
      throw new Error('Failed to update delivery zone');
    }

    // Clean up created zone
    await request('DELETE', `/api/v1/admin/delivery-zones/${createdZoneId}`, null, authHeaders);

    // 4. Create real order to verify automatic memo generation
    const publicZonesRes = await request('GET', '/api/v1/delivery-zones');
    const zone = publicZonesRes.data.data[0];

    const prodsRes = await request('GET', '/api/v1/products');
    const products = Array.isArray(prodsRes.data?.data) ? prodsRes.data.data : prodsRes.data?.data?.products;
    const prod = products[0];

    const prodDetail = await request('GET', `/api/v1/products/${prod.slug}`);
    const variant = prodDetail.data.data.variants[0];

    const orderPayload = {
      customerName: 'তৌহিদুল ইসলাম',
      customerPhone: '01899998888',
      deliveryAddress: {
        division: 'ঢাকা',
        district: 'ঢাকা',
        thana: 'উত্তরা',
        fullAddress: 'সেক্টর ৪, রোড ৭, বাড়ি ১৫'
      },
      deliveryZoneId: zone._id,
      customerNote: 'ক্যাশ অন ডেলিভারি মেমো টেস্ট',
      items: [{ productId: prod._id, variantId: variant._id, quantity: 1 }],
      idempotencyKey: 'memo_test_' + Date.now()
    };

    const orderRes = await request('POST', '/api/v1/orders', orderPayload);
    console.log('4. Order Creation -> Status:', orderRes.status, 'Order No:', orderRes.data?.data?.orderNumber, 'Memo No:', orderRes.data?.data?.memoNumber);
    if (orderRes.status !== 201 || !orderRes.data?.data?.memoNumber) {
      throw new Error('Order creation or memo number generation failed');
    }

    const createdOrder = orderRes.data.data;
    const orderNumber = createdOrder.orderNumber;
    const accessToken = createdOrder.accessToken;

    // 5. Customer Memo Access with Token
    const memoTokenRes = await request('GET', `/api/v1/orders/${orderNumber}/memo?token=${accessToken}`);
    console.log('5. GET /api/v1/orders/:orderNumber/memo (With Token) -> Status:', memoTokenRes.status, 'Has 3D Logo:', memoTokenRes.raw?.includes('3D%20Logo.png'));
    if (memoTokenRes.status !== 200 || !memoTokenRes.raw?.includes('অর্ডার কনফার্মেশন মেমো')) {
      throw new Error('Customer memo access failed');
    }

    // 6. Memo Security: Unauthorized Access Rejection without Token or Phone
    const unauthMemoRes = await request('GET', `/api/v1/orders/${orderNumber}/memo`);
    console.log('6. GET /api/v1/orders/:orderNumber/memo (Unauthorized) -> Status:', unauthMemoRes.status, '(Correctly rejected with 401)');
    if (unauthMemoRes.status !== 401) {
      throw new Error('Expected 401 for unauthorized memo access');
    }

    // 7. Admin Order Memo Access
    const adminInvoiceRes = await request('GET', `/api/v1/admin/orders/${createdOrder._id}/invoice`, null, authHeaders);
    console.log('7. GET /api/v1/admin/orders/:id/invoice (Admin Memo) -> Status:', adminInvoiceRes.status, 'Length:', adminInvoiceRes.raw?.length);
    if (adminInvoiceRes.status !== 200) {
      throw new Error('Admin invoice/memo access failed');
    }

    // 8. Manual Courier Details Update
    const courierRes = await request(
      'PATCH',
      `/api/v1/admin/orders/${createdOrder._id}/courier`,
      {
        provider: 'Steadfast Courier',
        consignmentId: 'STDF-998877',
        trackingNumber: 'TRK-112233',
        trackingUrl: 'https://steadfast.com.bd/tracking/STDF-998877',
        shippingCost: 7000
      },
      authHeaders
    );
    console.log('8. PATCH /api/v1/admin/orders/:id/courier -> Status:', courierRes.status, 'Provider:', courierRes.data?.data?.courier?.provider);
    if (courierRes.status !== 200 || courierRes.data?.data?.courier?.consignmentId !== 'STDF-998877') {
      throw new Error('Courier details update failed');
    }

    // 9. Dashboard Integration Check (COD records & delivery charges)
    const dashRes = await request('GET', '/api/v1/admin/dashboard', null, authHeaders);
    const bo = dashRes.data?.data?.businessOverview;
    console.log('9. Dashboard COD & Courier overview -> Total Orders:', bo?.totalOrders?.count, 'Outstanding COD:', bo?.outstandingCod?.amountPoisha);
    if (dashRes.status !== 200 || typeof bo?.outstandingCod?.amountPoisha !== 'number') {
      throw new Error('Dashboard COD integration failed');
    }

    console.log('\n--- ALL STEP 11 TESTS PASSED SUCCESSFULLY! ---');
  } finally {
    await User.deleteOne({ email: testAdminEmail });
    await mongoose.disconnect();
  }
}

runStep11Tests().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
