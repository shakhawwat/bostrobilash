const http = require('http');
const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../.env') });

const {
  User,
  Role,
  Product,
  Category,
  ProductVariant,
  Order,
  InventoryMovement,
  Purchase,
  Supplier,
  FinancialAccount
} = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');
const app = require('../src/app');

const TEST_PORT = 3097;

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

async function runTests() {
  console.log('=== Bostrobilash: Product Permanent Deletion Test Suite ===');

  await connectDB();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(TEST_PORT, r));
  console.log(`✓ Test server running on port ${TEST_PORT}`);

  const adminEmail = 'deletion_admin_test@bostrobilash.com';
  const staffEmail = 'deletion_staff_no_perm@bostrobilash.com';
  const testPassword = 'SecureAdminSecret2026!';

  let testCat = null;
  const createdProductIds = [];
  const createdVariantIds = [];
  const createdOrderIds = [];
  const createdMovementIds = [];

  try {
    // 0. Setup test users
    await User.deleteMany({ email: { $in: [adminEmail, staffEmail] } });
    const passwordHash = await bcrypt.hash(testPassword, 10);

    const adminUser = await User.create({
      name: 'ডিলিট অ্যাডমিন পরীক্ষক',
      email: adminEmail,
      passwordHash,
      role: 'admin',
      isActive: true
    });

    // Create staff role without products.delete permission
    let viewOnlyRole = await Role.findOne({ name: 'test_product_viewer' });
    if (!viewOnlyRole) {
      viewOnlyRole = await Role.create({
        name: 'test_product_viewer',
        slug: 'test-product-viewer',
        displayName: 'Product Viewer Only',
        permissions: ['products.view', 'products.edit']
      });
    }

    const staffUser = await User.create({
      name: 'ভিউ অনলি স্টাফ',
      email: staffEmail,
      passwordHash,
      role: 'admin',
      roleId: viewOnlyRole._id,
      isActive: true
    });

    // Admin Login & CSRF
    const csrfRes = await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' });
    let adminCookie = csrfRes.setCookie ? csrfRes.setCookie[0].split(';')[0] : '';
    const adminLoginRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/auth/login',
        method: 'POST',
        headers: { 'x-csrf-token': csrfRes.data.csrfToken }
      },
      JSON.stringify({ email: adminEmail, password: testPassword }),
      adminCookie
    );
    if (adminLoginRes.setCookie) adminCookie = adminLoginRes.setCookie[0].split(';')[0];
    const adminCsrf = adminLoginRes.data.data?.csrfToken || (
      await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' }, null, adminCookie)
    ).data.csrfToken;
    console.log('✓ Admin login established with full permissions');

    // Staff Login & CSRF
    const staffCsrfRes = await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' });
    let staffCookie = staffCsrfRes.setCookie ? staffCsrfRes.setCookie[0].split(';')[0] : '';
    const staffLoginRes = await makeRequest(
      {
        hostname: 'localhost',
        path: '/api/v1/admin/auth/login',
        method: 'POST',
        headers: { 'x-csrf-token': staffCsrfRes.data.csrfToken }
      },
      JSON.stringify({ email: staffEmail, password: testPassword }),
      staffCookie
    );
    if (staffLoginRes.setCookie) staffCookie = staffLoginRes.setCookie[0].split(';')[0];
    const staffCsrf = staffLoginRes.data.data?.csrfToken || (
      await makeRequest({ hostname: 'localhost', path: '/api/v1/admin/auth/csrf', method: 'GET' }, null, staffCookie)
    ).data.csrfToken;
    console.log('✓ Staff login established (no products.delete permission)');

    // Setup Test Category
    testCat = await Category.findOne({ slug: 'test-del-cat' });
    if (!testCat) {
      testCat = await Category.create({
        name: 'ডিলিট টেস্ট ক্যাটাগরি',
        slug: 'test-del-cat',
        isActive: true
      });
    }

    // Helper to create a test product
    async function createTestProd(custom = {}) {
      const ts = Date.now().toString().slice(-6) + Math.floor(Math.random() * 1000);
      const prod = await Product.create({
        name: custom.name || `টেস্ট পণ্য ${ts}`,
        nameEn: custom.nameEn || `Test Product ${ts}`,
        sku: custom.sku || `DEL-TEST-${ts}`,
        slug: custom.slug || `del-test-${ts}`,
        categoryId: testCat._id,
        productType: 'ready-made',
        regularPrice: 250000,
        purchaseCost: 150000,
        images: ['/uploads/products/sample1.jpg', '/uploads/products/sample2.jpg', '/uploads/products/sample3.jpg'],
        status: custom.status || 'draft',
        ...custom
      });
      createdProductIds.push(prod._id);

      const variant = await ProductVariant.create({
        productId: prod._id,
        sku: `${prod.sku}-V1`,
        size: 'M',
        color: 'Black',
        stock: custom.stock !== undefined ? custom.stock : 0,
        reservedStock: 0,
        isActive: true
      });
      createdVariantIds.push(variant._id);

      return { prod, variant };
    }

    // ==========================================
    // 1. DELETE AN UNUSED PRODUCT
    // ==========================================
    console.log('\n--- 1. Testing Unused Product Permanent Deletion ---');
    const { prod: unusedProd, variant: unusedVar } = await createTestProd({ stock: 0 });

    const delUnusedRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${unusedProd._id}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );

    if (delUnusedRes.status !== 200 || !delUnusedRes.data.deleted || !delUnusedRes.data.permanent) {
      throw new Error('Unused product deletion failed: ' + JSON.stringify(delUnusedRes));
    }
    const checkUnusedProdDB = await Product.findById(unusedProd._id);
    const checkUnusedVarDB = await ProductVariant.findById(unusedVar._id);
    if (checkUnusedProdDB !== null || checkUnusedVarDB !== null) {
      throw new Error('Unused product or variant was not physically removed from database');
    }
    console.log('✓ Unused product and its variants were permanently deleted from the database');

    // ==========================================
    // 2. DELETE AN ARCHIVED PRODUCT
    // ==========================================
    console.log('\n--- 2. Testing Archived Product Permanent Deletion ---');
    const { prod: archivedProd, variant: archivedVar } = await createTestProd({ stock: 0, status: 'archived' });

    const delArchivedRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${archivedProd._id}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );

    if (delArchivedRes.status !== 200 || !delArchivedRes.data.deleted || !delArchivedRes.data.permanent) {
      throw new Error('Archived product deletion failed: ' + JSON.stringify(delArchivedRes));
    }
    const checkArchivedDB = await Product.findById(archivedProd._id);
    if (checkArchivedDB !== null) {
      throw new Error('Archived product was not permanently deleted');
    }
    console.log('✓ Archived product without dependencies was permanently deleted');

    // ==========================================
    // 3. DELETE A PRODUCT WITH MULTIPLE VARIANTS
    // ==========================================
    console.log('\n--- 3. Testing Product with Multiple Variants Deletion ---');
    const { prod: multiVarProd } = await createTestProd({ stock: 0 });
    const v2 = await ProductVariant.create({
      productId: multiVarProd._id,
      sku: `${multiVarProd.sku}-V2`,
      size: 'L',
      color: 'White',
      stock: 0,
      reservedStock: 0,
      isActive: true
    });
    createdVariantIds.push(v2._id);

    const delMultiRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${multiVarProd._id}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );
    if (delMultiRes.status !== 200 || !delMultiRes.data.deleted) {
      throw new Error('Multi-variant product deletion failed: ' + JSON.stringify(delMultiRes));
    }
    const remainingVariants = await ProductVariant.find({ productId: multiVarProd._id });
    if (remainingVariants.length > 0) {
      throw new Error('Associated variants were not removed on product deletion');
    }
    console.log('✓ Product and all associated variants were permanently deleted');

    // ==========================================
    // 4. HANDLE PRODUCTS WITH REMAINING STOCK
    // ==========================================
    console.log('\n--- 4. Testing Product with Remaining Stock Guard ---');
    const { prod: stockedProd } = await createTestProd({ stock: 15 });

    const delStockedRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${stockedProd._id}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );

    if (delStockedRes.status !== 400) {
      throw new Error('Product with remaining stock should be rejected with 400, got: ' + delStockedRes.status);
    }
    if (!delStockedRes.data.message || !delStockedRes.data.message.includes('স্টক অবশিষ্ট')) {
      throw new Error('Expected stock adjustment warning message, got: ' + delStockedRes.data.message);
    }
    // Verify product still intact and NOT archived
    const checkStockedDB = await Product.findById(stockedProd._id);
    if (checkStockedDB.status === 'archived' || checkStockedDB.status === 'deleted') {
      throw new Error('Product status was improperly modified despite rejection');
    }
    console.log('✓ Deletion rejected when remaining stock exists (valid inventory adjustment required)');

    // ==========================================
    // 5. HANDLE PRODUCTS WITH PREVIOUS ORDERS & HISTORICAL RECORDS
    // ==========================================
    console.log('\n--- 5. Testing Product Deletion with Previous Orders ---');
    // Stock is 0, but historical order exists
    const { prod: orderedProd, variant: orderedVar } = await createTestProd({ stock: 0 });

    const testOrder = await Order.create({
      orderNumber: `ORD-DEL-TEST-${Date.now().toString().slice(-5)}`,
      customerName: 'Customer Historical',
      customerPhone: '01711000000',
      shippingAddress: 'House 1, Road 2, Dhaka',
      deliveryZone: 'inside_dhaka',
      orderStatus: 'delivered',
      paymentStatus: 'paid',
      items: [
        {
          productId: orderedProd._id,
          variantId: orderedVar._id,
          title: orderedProd.name,
          sku: orderedProd.sku,
          unitPrice: 250000,
          quantity: 2,
          totalPrice: 500000,
          purchaseCost: 150000
        }
      ],
      subtotal: 500000,
      deliveryCharge: 6000,
      totalAmount: 506000
    });
    createdOrderIds.push(testOrder._id);

    const delOrderedRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${orderedProd._id}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );

    if (delOrderedRes.status !== 200 || !delOrderedRes.data.deleted || !delOrderedRes.data.permanent) {
      throw new Error('Ordered product deletion failed: ' + JSON.stringify(delOrderedRes));
    }

    // Verify DB preservation for referential integrity
    const preservedProd = await Product.findById(orderedProd._id);
    if (!preservedProd || preservedProd.status !== 'deleted' || !preservedProd.deletedAt) {
      throw new Error('Product should be transitioned to explicit deleted status to preserve order references');
    }
    // Verify historical order and item snapshots are 100% intact
    const verifiedOrder = await Order.findById(testOrder._id);
    if (!verifiedOrder || verifiedOrder.items.length === 0 || verifiedOrder.items[0].sku !== orderedProd.sku) {
      throw new Error('Historical order item integrity was damaged!');
    }
    console.log('✓ Product transitioned to explicit deleted state; historical orders and snapshots preserved');

    // ==========================================
    // 6. OPERATIONAL CATALOG EXCLUSION CHECKS
    // ==========================================
    console.log('\n--- 6. Verifying Deleted Product is Excluded from Catalog ---');

    // Admin products listing
    const adminListRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products?search=${orderedProd.sku}`,
        method: 'GET'
      },
      null,
      adminCookie
    );
    if (adminListRes.data.data?.length > 0) {
      throw new Error('Deleted product unexpectedly appeared in admin products listing!');
    }
    console.log('✓ Deleted product does NOT appear in Admin Products Management');

    // Storefront listing
    const storefrontListRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/products?search=${orderedProd.sku}`,
        method: 'GET'
      }
    );
    if (storefrontListRes.data.data?.length > 0) {
      throw new Error('Deleted product unexpectedly appeared in storefront listing!');
    }
    console.log('✓ Deleted product does NOT appear in Storefront listing / search');

    // Storefront product details
    const storefrontSlugRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/products/${orderedProd.slug}`,
        method: 'GET'
      }
    );
    if (storefrontSlugRes.status !== 404) {
      throw new Error('Storefront slug query for deleted product did not return 404, got: ' + storefrontSlugRes.status);
    }
    console.log('✓ Deleted product slug returns 404 on Storefront');

    // Admin invoice product search
    const invoiceSearchRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/invoices/products?search=${orderedProd.sku}`,
        method: 'GET'
      },
      null,
      adminCookie
    );
    if (invoiceSearchRes.data.data?.some((p) => p.sku === orderedProd.sku)) {
      throw new Error('Deleted product appeared in invoice product selection!');
    }
    console.log('✓ Deleted product does NOT appear in manual invoice product selection');

    // ==========================================
    // 7. ARCHIVE AND RESTORE WORKFLOW
    // ==========================================
    console.log('\n--- 7. Testing Archive & Restore Workflow ---');
    const { prod: archiveTestProd } = await createTestProd({ status: 'active' });

    // Archive
    const archiveRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${archiveTestProd._id}/archive`,
        method: 'POST',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );
    if (archiveRes.status !== 200 || !archiveRes.data.archived) {
      throw new Error('Archiving product failed: ' + JSON.stringify(archiveRes));
    }
    const checkArchivedStatus = await Product.findById(archiveTestProd._id);
    if (checkArchivedStatus.status !== 'archived') {
      throw new Error('Product status is not archived');
    }
    console.log('✓ Product successfully archived');

    // Restore
    const restoreRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${archiveTestProd._id}/restore`,
        method: 'POST',
        headers: { 'x-csrf-token': adminCsrf }
      },
      null,
      adminCookie
    );
    if (restoreRes.status !== 200 || !restoreRes.data.restored) {
      throw new Error('Restoring product failed: ' + JSON.stringify(restoreRes));
    }
    const checkRestoredStatus = await Product.findById(archiveTestProd._id);
    if (checkRestoredStatus.status !== 'active') {
      throw new Error('Product was not restored to active status');
    }
    console.log('✓ Archived product successfully restored to active catalog');

    // ==========================================
    // 8. SECURITY & PERMISSION ENFORCEMENT
    // ==========================================
    console.log('\n--- 8. Testing Security & Authorization Enforcement ---');
    const { prod: secProd } = await createTestProd({ stock: 0 });

    // Unauthenticated request
    const noAuthRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${secProd._id}`,
        method: 'DELETE'
      }
    );
    if (noAuthRes.status !== 401) {
      throw new Error('Unauthenticated deletion request should be 401, got: ' + noAuthRes.status);
    }
    console.log('✓ Unauthenticated deletion rejected (401)');

    // Missing CSRF token
    const noCsrfRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${secProd._id}`,
        method: 'DELETE'
      },
      null,
      adminCookie
    );
    if (noCsrfRes.status !== 403) {
      throw new Error('Missing CSRF token deletion request should be 403, got: ' + noCsrfRes.status);
    }
    console.log('✓ Missing CSRF token rejected (403)');

    // Unauthorized staff without products.delete permission
    const noPermRes = await makeRequest(
      {
        hostname: 'localhost',
        path: `/api/v1/admin/products/${secProd._id}`,
        method: 'DELETE',
        headers: { 'x-csrf-token': staffCsrf }
      },
      null,
      staffCookie
    );
    if (noPermRes.status !== 403) {
      throw new Error('Unauthorized staff deletion request should be 403, got: ' + noPermRes.status);
    }
    console.log('✓ User without products.delete permission rejected (403)');

    console.log('\n============================================================');
    console.log('🎉 ALL PRODUCT PERMANENT DELETION TESTS PASSED SUCCESSFULLY!');
    console.log('============================================================');

  } finally {
    // Cleanup isolated test data
    console.log('\nCleaning up test artifacts...');
    if (createdOrderIds.length > 0) {
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdMovementIds.length > 0) {
      await InventoryMovement.deleteMany({ _id: { $in: createdMovementIds } });
    }
    if (createdVariantIds.length > 0) {
      await ProductVariant.deleteMany({ _id: { $in: createdVariantIds } });
    }
    if (createdProductIds.length > 0) {
      await Product.deleteMany({ _id: { $in: createdProductIds } });
    }
    if (testCat) {
      await Category.deleteOne({ _id: testCat._id });
    }
    await User.deleteMany({ email: { $in: [adminEmail, staffEmail] } });
    await Role.deleteOne({ name: 'test_product_viewer' });

    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    console.log('✓ Cleanup complete and test server stopped');
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('❌ Test suite failed with error:', err);
  process.exit(1);
});
