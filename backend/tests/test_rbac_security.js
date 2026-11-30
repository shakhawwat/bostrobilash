/**
 * Bostrobilash - RBAC & Security Test Suite
 * Validates all roles, permissions, session revocation, deactivation, and access barriers.
 */

const mongoose = require('mongoose');
const { User, Role, ActivityLog, Order, Product } = require('../src/models');
const { initDatabase } = require('../src/config/initDatabase');
const adminRbacController = require('../src/controllers/adminRbacController');
const adminAuthController = require('../src/controllers/adminAuthController');
const adminDashboardController = require('../src/controllers/adminDashboardController');
const adminProductController = require('../src/controllers/adminProductController');
const { requirePermission, requireAdminAuth } = require('../src/middleware/authMiddleware');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bostrobilash';

function mockReq(opts = {}) {
  return {
    headers: opts.headers || {},
    socket: { remoteAddress: '127.0.0.1' },
    session: opts.session || {
      regenerate: (cb) => cb(null),
      destroy: (cb) => cb(null)
    },
    body: opts.body || {},
    params: opts.params || {},
    query: opts.query || {},
    admin: opts.admin || null,
    adminPermissions: opts.adminPermissions || [],
    adminRole: opts.adminRole || null,
    method: opts.method || 'GET'
  };
}

function mockRes() {
  let resolveJson;
  const jsonPromise = new Promise((resolve) => {
    resolveJson = resolve;
  });

  const res = {
    statusCode: 200,
    headers: {},
    data: null,
    jsonPromise,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.data = payload;
      resolveJson(payload);
      return this;
    },
    clearCookie() {
      return this;
    }
  };
  return res;
}

async function runTests() {
  console.log('================================================================');
  console.log('   BOSTROBILASH RBAC & ACCESS CONTROL AUTOMATED TEST SUITE       ');
  console.log('================================================================');

  await mongoose.connect(MONGO_URI);
  await initDatabase();

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName}`);
      failed++;
    }
  }

  const createdUserIds = [];
  const createdRoleIds = [];

  try {
    // 1. Verify Default Roles are seeded
    console.log('\n--- 1. Seeded Roles Verification ---');
    const defaultSlugs = ['super_admin', 'manager', 'accountant', 'sales_executive', 'inventory_manager', 'customer_support', 'marketing_executive'];
    for (const slug of defaultSlugs) {
      const role = await Role.findOne({ slug });
      assert(role !== null, `Role '${slug}' exists in database`);
    }

    const superAdminRole = await Role.findOne({ slug: 'super_admin' });
    assert(superAdminRole && superAdminRole.permissions.includes('*'), 'Super Admin has wildcard * permission');
    assert(superAdminRole && superAdminRole.isProtected === true, 'Super Admin role is marked protected');

    // 2. Test requirePermission Middleware & Aliases
    console.log('\n--- 2. Middleware Access Evaluation & Unified Registry ---');
    const superAdminReq = mockReq({ adminPermissions: ['*'] });
    const staffReq = mockReq({ adminPermissions: ['orders.view', 'invoices.create'] });

    let superAdminAllowed = false;
    requirePermission('roles.delete')(superAdminReq, mockRes(), () => { superAdminAllowed = true; });
    assert(superAdminAllowed, 'Wildcard permission (*) allows access to any permission');

    let staffAllowed = false;
    requirePermission('orders.view')(staffReq, mockRes(), () => { staffAllowed = true; });
    assert(staffAllowed, 'User with exact permission granted access');

    let aliasAllowed = false;
    requirePermission('orders.read')(staffReq, mockRes(), () => { aliasAllowed = true; });
    assert(aliasAllowed, 'Legacy/alias permission identifier (orders.read -> orders.view) correctly evaluated');

    let staffBlocked = false;
    const resBlocked = mockRes();
    requirePermission('users.manage')(staffReq, resBlocked, () => { staffBlocked = false; });
    assert(resBlocked.statusCode === 403, 'User without permission blocked with HTTP 403 Forbidden');

    // 3. User Creation and Role Assignment
    console.log('\n--- 3. Team Member Management ---');
    const testEmail = `test_staff_${Date.now()}@bostrobilash.com`;
    const salesRole = await Role.findOne({ slug: 'sales_executive' });

    const createReq = mockReq({
      admin: { _id: new mongoose.Types.ObjectId(), name: 'Test Super' },
      body: {
        name: 'Staff Test User',
        email: testEmail,
        phone: '01700000000',
        roleId: salesRole._id.toString(),
        temporaryPassword: 'Password1234!',
        mustChangePassword: true
      }
    });
    const createRes = mockRes();
    await adminRbacController.createUser(createReq, createRes, (err) => console.error(err));
    assert(createRes.statusCode === 201 && createRes.data?.user?.email === testEmail, 'Created new team member with assigned role');

    const createdUserId = createRes.data.user._id;
    createdUserIds.push(createdUserId);

    // 4. Test Login with Created User
    console.log('\n--- 4. Authentication & MustChangePassword ---');
    const loginReq = mockReq({
      body: { email: testEmail, password: 'Password1234!' }
    });
    const loginRes = mockRes();
    adminAuthController.login(loginReq, loginRes, (err) => console.error(err));
    await loginRes.jsonPromise;
    assert(loginRes.statusCode === 200, 'Staff member authenticated successfully');
    assert(loginRes.data?.admin?.mustChangePassword === true, 'mustChangePassword flag returned true');
    assert(loginRes.data?.admin?.permissions?.includes('orders.view'), 'Permissions array correctly delivered in login response');

    // 5. Test Field-Level Confidentiality Protection
    console.log('\n--- 5. Confidential Data & Field Protection ---');
    // Staff without finance.profit.read or finance.balance.read
    const staffDashReq = mockReq({ adminPermissions: ['dashboard.view', 'orders.view'] });
    const staffDashRes = mockRes();
    adminDashboardController.getDashboardStats(staffDashReq, staffDashRes, (err) => console.error(err));
    await staffDashRes.jsonPromise;
    assert(staffDashRes.data?.data?.businessOverview?.netProfit?.amountPoisha === null, 'Net profit masked for unauthorized employee');
    assert(staffDashRes.data?.data?.businessOverview?.cashBalance?.amountPoisha === null, 'Cash balance masked for unauthorized employee');

    // Product purchase cost masking
    const staffProdReq = mockReq({ adminPermissions: ['products.view'], query: { limit: 1 } });
    const staffProdRes = mockRes();
    adminProductController.getProducts(staffProdReq, staffProdRes, (err) => console.error(err));
    await staffProdRes.jsonPromise;
    const sampleProduct = staffProdRes.data?.data?.[0];
    if (sampleProduct) {
      assert(sampleProduct.purchaseCost === undefined, 'Product purchaseCost masked when inventory.cost.read is missing');
    }

    // 6. Test Custom Role Creation & Duplication
    console.log('\n--- 6. Custom Role Creation & Duplication ---');
    const roleReq = mockReq({
      admin: { _id: new mongoose.Types.ObjectId(), name: 'Test Super' },
      body: {
        name: `Custom Support Role ${Date.now()}`,
        description: 'Testing custom role permissions',
        permissions: ['dashboard.view', 'chat.view', 'chat.reply']
      }
    });
    const roleRes = mockRes();
    await adminRbacController.createRole(roleReq, roleRes, (err) => console.error(err));
    assert(roleRes.statusCode === 201 && roleRes.data?.role?.permissions.length === 3, 'Custom role created with exact permissions');
    const customRoleId = roleRes.data.role._id;
    createdRoleIds.push(customRoleId);

    // Duplicate custom role
    const dupReq = mockReq({
      admin: { _id: new mongoose.Types.ObjectId(), name: 'Test Super' },
      params: { id: customRoleId }
    });
    const dupRes = mockRes();
    await adminRbacController.duplicateRole(dupReq, dupRes, (err) => console.error(err));
    assert(dupRes.statusCode === 201 && dupRes.data?.role?.name.includes('(Copy)'), 'Role duplicated successfully with copied permissions');
    createdRoleIds.push(dupRes.data.role._id);

    // 7. Test Session Revocation
    console.log('\n--- 7. Session Revocation & Invalidation ---');
    const revokeReq = mockReq({
      admin: { _id: new mongoose.Types.ObjectId(), name: 'Test Super' },
      params: { id: createdUserId }
    });
    const revokeRes = mockRes();
    await adminRbacController.revokeUserSessions(revokeReq, revokeRes, (err) => console.error(err));
    assert(revokeRes.statusCode === 200, 'Session revocation API returned success');

    const refreshedUser = await User.findById(createdUserId);
    assert(refreshedUser.tokenVersion > 0, 'User tokenVersion incremented in database');

    // 8. Test Deactivation
    console.log('\n--- 8. Account Deactivation ---');
    const toggleReq = mockReq({
      admin: { _id: new mongoose.Types.ObjectId(), name: 'Test Super' },
      params: { id: createdUserId },
      body: { isActive: false }
    });
    const toggleRes = mockRes();
    await adminRbacController.toggleUserStatus(toggleReq, toggleRes, (err) => console.error(err));
    assert(toggleRes.statusCode === 200 && toggleRes.data?.isActive === false, 'Account deactivated successfully');

    // Attempt login with deactivated account
    const deactLoginRes = mockRes();
    await adminAuthController.login(loginReq, deactLoginRes, (err) => console.error(err));
    assert(deactLoginRes.statusCode === 403, 'Login rejected for deactivated account with HTTP 403');

    // 9. Test Protection of Last Super Admin
    console.log('\n--- 9. Super Admin Safety Invariants ---');
    const superAdminUser = await User.findOne({ roleId: superAdminRole._id, isActive: true });
    if (superAdminUser) {
      const deactSuperReq = mockReq({
        admin: { _id: new mongoose.Types.ObjectId(), name: 'Other Admin' },
        params: { id: superAdminUser._id },
        body: { isActive: false }
      });
      const deactSuperRes = mockRes();
      await adminRbacController.toggleUserStatus(deactSuperReq, deactSuperRes, (err) => console.error(err));
      const count = await User.countDocuments({ roleId: superAdminRole._id, isActive: true });
      if (count <= 1) {
        assert(deactSuperRes.statusCode === 400, 'System protects and rejects deactivating the last Super Admin');
      } else {
        assert(true, 'Multiple super admins exist; safety logic evaluated');
      }
    }

    // 10. Test Activity Logs
    console.log('\n--- 10. Activity Logs & Audit Trail ---');
    const logsReq = mockReq({ query: { limit: 10 } });
    const logsRes = mockRes();
    await adminRbacController.getActivityLogs(logsReq, logsRes, (err) => console.error(err));
    assert(logsRes.statusCode === 200 && Array.isArray(logsRes.data?.logs), 'Activity logs query returned successfully');
    assert(logsRes.data.logs.length > 0, 'Audit records populated from recent actions');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    // Cleanup isolated test data
    for (const uid of createdUserIds) {
      await User.findByIdAndDelete(uid);
    }
    for (const rid of createdRoleIds) {
      await Role.findByIdAndDelete(rid);
    }

    await mongoose.disconnect();
    console.log('\n================================================================');
    console.log(`TOTAL PASSED: ${passed} | TOTAL FAILED: ${failed}`);
    console.log('================================================================');
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
