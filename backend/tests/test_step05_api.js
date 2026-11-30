require('dotenv').config();
const http = require('http');

async function testAPIs() {
  console.log('--- Starting Step 05 Backend API Verification ---');
  const targetPort = 3002;

  const fetchJson = (path) => new Promise((resolve, reject) => {
    http.get(`http://localhost:${targetPort}${path}`, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    }).on('error', reject);
  });

  // 1. Test /api/v1/products
  const prodRes = await fetchJson('/api/v1/products?limit=4');
  if (prodRes.status !== 200 || !prodRes.data.success || prodRes.data.data.length === 0) {
    throw new Error(`Failed /api/v1/products: ${JSON.stringify(prodRes)}`);
  }
  // Verify sensitive fields excluded
  for (const item of prodRes.data.data) {
    if (item.purchaseCost !== undefined) throw new Error('Security flaw: purchaseCost exposed in product listing!');
  }
  console.log(`✓ /api/v1/products returned ${prodRes.data.data.length} products, total: ${prodRes.data.pagination.total}`);

  // 2. Test pagination
  const page2Res = await fetchJson('/api/v1/products?page=2&limit=4');
  if (page2Res.status !== 200 || page2Res.data.pagination.page !== 2) {
    throw new Error('Pagination page 2 test failed');
  }
  console.log('✓ /api/v1/products pagination verified');

  // 3. Test filtering by category
  const catFilterRes = await fetchJson('/api/v1/products?category=saree');
  if (catFilterRes.status !== 200 || !catFilterRes.data.data.every(p => p.categoryId?.slug === 'saree')) {
    throw new Error('Category filter test failed');
  }
  console.log(`✓ /api/v1/products category filter verified (${catFilterRes.data.data.length} saree items)`);

  // 4. Test safe search
  const searchRes = await fetchJson('/api/v1/products?search=জামদানি');
  if (searchRes.status !== 200 || searchRes.data.data.length === 0) {
    throw new Error('Search test failed');
  }
  console.log(`✓ /api/v1/products search verified (${searchRes.data.data.length} match)`);

  // 5. Test search with regex special characters (safe escaping test)
  const safeRegexRes = await fetchJson('/api/v1/products?search=%5B%5D%28%29%2A%2B%3F%5E%24');
  if (safeRegexRes.status !== 200) {
    throw new Error('Search regex injection escaping failed');
  }
  console.log('✓ Safe regex search injection prevention verified');

  // 6. Test variant filtering (size)
  const sizeRes = await fetchJson('/api/v1/products?size=' + encodeURIComponent('১২ হাত'));
  if (sizeRes.status !== 200 || sizeRes.data.data.length === 0) {
    throw new Error('Variant size filter test failed');
  }
  console.log(`✓ Variant size filter verified (${sizeRes.data.data.length} products match size ১২ হাত)`);

  // 7. Test /api/v1/products/:slug
  const singleRes = await fetchJson('/api/v1/products/premium-jamdani-saree');
  if (singleRes.status !== 200 || singleRes.data.data.slug !== 'premium-jamdani-saree') {
    throw new Error('Product details test failed');
  }
  if (singleRes.data.data.purchaseCost !== undefined) {
    throw new Error('Security flaw: purchaseCost exposed in product details!');
  }
  if (!singleRes.data.data.variants || singleRes.data.data.variants.length === 0) {
    throw new Error('Product variants missing in product details');
  }
  console.log(`✓ /api/v1/products/:slug verified with ${singleRes.data.data.variants.length} variant(s)`);

  // 8. Test 404 for unknown product
  const notFoundRes = await fetchJson('/api/v1/products/non-existent-product-slug-xyz');
  if (notFoundRes.status !== 404) {
    throw new Error('Unknown product should return 404');
  }
  console.log('✓ 404 returned for non-existent product');

  // 9. Test /api/v1/categories
  const catsRes = await fetchJson('/api/v1/categories');
  if (catsRes.status !== 200 || catsRes.data.data.length < 8) {
    throw new Error('Categories list test failed');
  }
  console.log(`✓ /api/v1/categories returned ${catsRes.data.data.length} categories`);

  // 10. Test /api/v1/categories/:slug
  const singleCatRes = await fetchJson('/api/v1/categories/saree');
  if (singleCatRes.status !== 200 || singleCatRes.data.data.slug !== 'saree') {
    throw new Error('Category details test failed');
  }
  console.log('✓ /api/v1/categories/:slug verified');

  // 11. Test /api/v1/banners
  const bannersRes = await fetchJson('/api/v1/banners');
  if (bannersRes.status !== 200 || bannersRes.data.data.length === 0) {
    throw new Error('Banners test failed');
  }
  console.log(`✓ /api/v1/banners returned ${bannersRes.data.data.length} banner(s)`);

  // 12. Test /api/v1/settings/public
  const settingsRes = await fetchJson('/api/v1/settings/public');
  if (settingsRes.status !== 200 || settingsRes.data.data.storeName !== 'বস্ত্রবিলাস') {
    throw new Error('Public settings test failed');
  }
  console.log('✓ /api/v1/settings/public verified');

  // 13. Test /api/v1/home aggregated endpoint
  const homeRes = await fetchJson('/api/v1/home');
  if (
    homeRes.status !== 200 ||
    !homeRes.data.data.banners ||
    !homeRes.data.data.categories ||
    !homeRes.data.data.newArrivals ||
    !homeRes.data.data.featured ||
    !homeRes.data.data.discounted
  ) {
    throw new Error('Aggregated /api/v1/home test failed');
  }
  console.log('✓ /api/v1/home returned complete aggregated homepage payload:');
  console.log(`  - Banners: ${homeRes.data.data.banners.length}`);
  console.log(`  - Categories: ${homeRes.data.data.categories.length}`);
  console.log(`  - New Arrivals: ${homeRes.data.data.newArrivals.length}`);
  console.log(`  - Featured: ${homeRes.data.data.featured.length}`);
  console.log(`  - Discounted: ${homeRes.data.data.discounted.length}`);

  console.log('--- Step 05 Backend API Verification COMPLETE: ALL TESTS PASSED ---');
  process.exit(0);
}

testAPIs().catch((err) => {
  console.error('API Verification Failed:', err);
  process.exit(1);
});
