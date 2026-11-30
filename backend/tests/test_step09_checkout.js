const http = require('http');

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
          try {
            resolve({ status: res.statusCode, data: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runStep09Tests() {
  console.log('--- Testing Step 09 Backend APIs ---');

  // 1. Delivery Zones API
  const zonesRes = await request('GET', '/api/v1/delivery-zones');
  console.log('1. GET /api/v1/delivery-zones -> Status:', zonesRes.status, 'Count:', zonesRes.data?.data?.length);
  if (zonesRes.status !== 200 || !zonesRes.data?.data?.length) {
    throw new Error('Delivery zones failed');
  }
  const sampleZone = zonesRes.data.data[0];

  // 2. Products API to get sample product & variant
  const prodsRes = await request('GET', '/api/v1/products');
  const products = Array.isArray(prodsRes.data?.data) ? prodsRes.data.data : prodsRes.data?.data?.products;
  const sampleProd = products?.[0];
  if (!sampleProd) throw new Error('No products found');
  console.log('2. Found sample product:', sampleProd.name, 'slug:', sampleProd.slug);

  // Fetch product details for variants
  const prodDetailRes = await request('GET', `/api/v1/products/${sampleProd.slug}`);
  const sampleVariant = prodDetailRes.data?.data?.variants?.[0];
  if (!sampleVariant) throw new Error('No variant found for product');
  console.log('   Variant SKU:', sampleVariant.sku, 'Stock:', sampleVariant.stock);

  // 3. Cart Validate API
  const validateRes = await request('POST', '/api/v1/cart/validate', {
    items: [
      {
        productId: sampleProd._id,
        variantId: sampleVariant._id,
        quantity: 1
      }
    ]
  });
  console.log('3. POST /api/v1/cart/validate -> Status:', validateRes.status, 'Subtotal:', validateRes.data?.data?.subtotal);
  if (validateRes.status !== 200 || !validateRes.data?.data?.items?.length) {
    throw new Error('Cart validation failed');
  }

  // 4. Order Creation API (COD)
  const idempotencyKey = 'test_step09_' + Date.now();
  const orderPayload = {
    customerName: 'মাসুদ রানা',
    customerPhone: '01712345678',
    alternativePhone: '01812345679',
    deliveryAddress: {
      division: 'ঢাকা',
      district: 'ঢাকা',
      thana: 'ধানমন্ডি',
      fullAddress: 'বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা'
    },
    deliveryZoneId: sampleZone._id,
    customerNote: 'সন্ধ্যায় ডেলিভারি করবেন',
    items: [
      {
        productId: sampleProd._id,
        variantId: sampleVariant._id,
        quantity: 1
      }
    ],
    idempotencyKey
  };

  const orderRes = await request('POST', '/api/v1/orders', orderPayload);
  console.log('4. POST /api/v1/orders -> Status:', orderRes.status, 'Order Number:', orderRes.data?.data?.orderNumber);
  if (orderRes.status !== 201 || !orderRes.data?.data?.orderNumber) {
    throw new Error('Order creation failed: ' + JSON.stringify(orderRes.data));
  }
  const createdOrderNumber = orderRes.data.data.orderNumber;

  // 5. Idempotency test (repeat with same idempotencyKey)
  const repeatOrderRes = await request('POST', '/api/v1/orders', orderPayload);
  console.log('5. Idempotency Check -> Status:', repeatOrderRes.status, 'Matched:', repeatOrderRes.data?.data?.orderNumber === createdOrderNumber);
  if (repeatOrderRes.status !== 200 || repeatOrderRes.data?.data?.orderNumber !== createdOrderNumber) {
    throw new Error('Idempotency failed');
  }

  // 6. Get Order By Order Number
  const getOrderRes = await request('GET', `/api/v1/orders/${createdOrderNumber}`);
  console.log('6. GET /api/v1/orders/:orderNumber -> Status:', getOrderRes.status, 'Customer:', getOrderRes.data?.data?.customerName);
  if (getOrderRes.status !== 200 || getOrderRes.data?.data?.orderNumber !== createdOrderNumber) {
    throw new Error('Get order failed');
  }

  console.log('ALL STEP 09 BACKEND TESTS PASSED!');
}

runStep09Tests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
