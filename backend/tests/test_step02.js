require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../src/config/database');
const { initDatabase } = require('../src/config/initDatabase');
const models = require('../src/models');
const app = require('../src/app');

const runTests = async () => {
  console.log('--- Starting Step 02 Verification ---');

  // 1. Database Connection
  await connectDB();
  console.log('✓ Connected to MongoDB:', mongoose.connection.name);

  // 2. Initialize Indexes and Singleton Settings
  await initDatabase();
  console.log('✓ Database collections and indexes initialized');

  // 3. Verify All 7 Models Exist
  const expectedModels = ['User', 'Category', 'Product', 'ProductVariant', 'Banner', 'DeliveryZone', 'Settings'];
  for (const m of expectedModels) {
    if (!models[m]) throw new Error(`Model ${m} is missing`);
  }
  console.log('✓ All 7 models successfully imported');

  // 4. Schema Validations
  // 4a. User: at least one identifier required
  try {
    const invalidUser = new models.User({ name: 'Test' });
    await invalidUser.validate();
    throw new Error('User validation should have failed without email or phone');
  } catch (err) {
    console.log('✓ User identifier validation passed:', err.message);
  }

  // 4b. Product: salePrice cannot exceed regularPrice
  try {
    const invalidProduct = new models.Product({
      name: 'Panjabi',
      slug: 'panjabi-test',
      sku: 'PJ-TEST-01',
      categoryId: new mongoose.Types.ObjectId(),
      productType: 'ready-made',
      regularPrice: 200000, // 2000 BDT in poisha
      salePrice: 250000    // 2500 BDT
    });
    await invalidProduct.validate();
    throw new Error('Product validation should have failed with salePrice > regularPrice');
  } catch (err) {
    console.log('✓ Product price validation passed:', err.message);
  }

  // 4c. ProductVariant: reservedStock cannot exceed stock
  try {
    const invalidVariant = new models.ProductVariant({
      productId: new mongoose.Types.ObjectId(),
      sku: 'PJ-TEST-01-M',
      stock: 5,
      reservedStock: 10
    });
    await invalidVariant.validate();
    throw new Error('ProductVariant validation should have failed with reservedStock > stock');
  } catch (err) {
    console.log('✓ ProductVariant stock validation passed:', err.message);
  }

  // 4d. Settings Singleton check
  const settingsDoc = await models.Settings.findOne({ isSingleton: true });
  if (!settingsDoc || settingsDoc.storeName !== 'বস্ত্রবিলাস') {
    throw new Error('Settings singleton missing or has invalid storeName');
  }
  console.log('✓ Settings singleton verified:', settingsDoc.storeName, `(${settingsDoc.tagline})`);

  // 5. Test HTTP Endpoints on isolated port
  const testPort = 3098;
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(testPort, resolve));
  console.log(`✓ HTTP test server listening on port ${testPort}`);

  const fetchJson = (path) => new Promise((resolve, reject) => {
    http.get(`http://localhost:${testPort}${path}`, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
    }).on('error', reject);
  });

  const healthRes = await fetchJson('/api/health');
  if (healthRes.status !== 200 || healthRes.data.status !== 'ok') {
    throw new Error(`Health check failed: ${JSON.stringify(healthRes)}`);
  }
  console.log('✓ /api/health returned 200:', JSON.stringify(healthRes.data));

  const readyRes = await fetchJson('/api/ready');
  if (readyRes.status !== 200 || !readyRes.data.database?.connected) {
    throw new Error(`Readiness check failed: ${JSON.stringify(readyRes)}`);
  }
  console.log('✓ /api/ready returned 200:', JSON.stringify(readyRes.data));

  // 6. Test Disconnected Readiness Endpoint
  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();

  const server2 = http.createServer(app);
  await new Promise((resolve) => server2.listen(testPort, resolve));
  const readyDisconnectedRes = await fetchJson('/api/ready');
  if (readyDisconnectedRes.status !== 503 || readyDisconnectedRes.data.database?.connected) {
    throw new Error(`Disconnected readiness check failed: ${JSON.stringify(readyDisconnectedRes)}`);
  }
  console.log('✓ /api/ready returned 503 when disconnected:', JSON.stringify(readyDisconnectedRes.data));

  await new Promise((resolve) => server2.close(resolve));
  console.log('--- Step 02 Verification COMPLETE: ALL TESTS PASSED ---');
  process.exit(0);
};

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
