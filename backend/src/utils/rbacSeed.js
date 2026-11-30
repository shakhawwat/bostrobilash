/**
 * Role-Based Access Control (RBAC) System Permissions & Roles Seeder
 * Bostrobilash E-Commerce Platform
 */

const { Role, User } = require('../models');

// 32 Administrative Modules Definition
const MODULES = [
  { id: 'dashboard', name: 'Dashboard' },
  { id: 'pos', name: 'POS & Quick Sale' },
  { id: 'orders', name: 'Order Management' },
  { id: 'invoices', name: 'Manual Sales & Invoices' },
  { id: 'tracking', name: 'Order Tracking & Shipment' },
  { id: 'products', name: 'Products Catalog' },
  { id: 'inventory', name: 'Inventory & Stock' },
  { id: 'categories', name: 'Categories' },
  { id: 'attributes', name: 'Attributes (Sizes, Colors)' },
  { id: 'customers', name: 'Customer Directory' },
  { id: 'chat', name: 'Live Support Chat' },
  { id: 'messages', name: 'Contact Messages' },
  { id: 'reviews', name: 'Product Reviews' },
  { id: 'banners', name: 'Banners & Sliders' },
  { id: 'coupons', name: 'Coupons & Discounts' },
  { id: 'pages', name: 'Static Page Content' },
  { id: 'cashbook', name: 'Cashbook & Cash in Hand' },
  { id: 'bank', name: 'Bank Accounts' },
  { id: 'mfs', name: 'Mobile Banking (bKash/Nagad)' },
  { id: 'expenses', name: 'Operating Expenses' },
  { id: 'suppliers', name: 'Suppliers' },
  { id: 'purchases', name: 'Purchase Invoices' },
  { id: 'cod', name: 'Courier COD Settlements' },
  { id: 'journal', name: 'Double-Entry Journal' },
  { id: 'pl_report', name: 'Profit & Loss Statement' },
  { id: 'sales_report', name: 'Sales & Revenue Analytics' },
  { id: 'balance_sheet', name: 'Balance Sheet & Ledger' },
  { id: 'settings', name: 'Store Settings' },
  { id: 'delivery', name: 'Delivery Zones & Shipping' },
  { id: 'users', name: 'Team Members' },
  { id: 'roles', name: 'Roles & Permissions' },
  { id: 'activity', name: 'Activity History & Audit' }
];

// Actions per module (Standardized)
const CRUD_ACTIONS = ['view', 'create', 'edit', 'delete'];

// Advanced business permissions
const ADVANCED_PERMISSIONS = [
  { id: 'orders.confirm', name: 'Confirm Orders', module: 'orders' },
  { id: 'orders.cancel', name: 'Cancel Orders', module: 'orders' },
  { id: 'orders.refund', name: 'Process Refunds', module: 'orders' },
  { id: 'invoices.price_override', name: 'Override Selling Price in Invoices', module: 'invoices' },
  { id: 'invoices.print', name: 'Print Invoices & Memos', module: 'invoices' },
  { id: 'customers.export', name: 'Export Customer Directory', module: 'customers' },
  { id: 'inventory.cost.read', name: 'View Product Purchase Cost / Valuation', module: 'inventory' },
  { id: 'inventory.adjust', name: 'Adjust Stock Quantities', module: 'inventory' },
  { id: 'finance.income.read', name: 'View Business Revenue & Income', module: 'sales_report' },
  { id: 'finance.profit.read', name: 'View Net Profit & Profit Margins', module: 'pl_report' },
  { id: 'finance.balance.read', name: 'View Bank, MFS & Cash Balances', module: 'bank' },
  { id: 'finance.expense.create', name: 'Post New Expenses', module: 'expenses' },
  { id: 'finance.cod.settle', name: 'Reconcile & Settle Courier COD', module: 'cod' },
  { id: 'finance.transaction.reverse', name: 'Reverse Financial Transactions', module: 'journal' },
  { id: 'reports.read', name: 'Read Financial & Sales Reports', module: 'sales_report' },
  { id: 'reports.export', name: 'Export Reports (CSV/PDF)', module: 'sales_report' },
  { id: 'chat.reply', name: 'Send Live Chat Agent Replies', module: 'chat' },
  { id: 'marketing.tracking.read', name: 'View Meta Pixel & Conversions API Settings', module: 'banners' },
  { id: 'marketing.tracking.update', name: 'Update Tracking Configuration & Pixel ID', module: 'banners' },
  { id: 'marketing.tracking.test', name: 'Test Conversions API Connection', module: 'banners' },
  { id: 'marketing.tracking.logs.read', name: 'View Tracking Event Transmission Logs', module: 'banners' },
  { id: 'marketing.tracking.secret.manage', name: 'Configure Meta Conversions API Access Token', module: 'banners' },
  { id: 'users.manage', name: 'Manage Team Member Accounts', module: 'users' },
  { id: 'roles.manage', name: 'Manage Roles & Permissions Matrix', module: 'roles' },
  { id: 'audit.read', name: 'View System Audit Trail & Activity Logs', module: 'activity' }
];

// Unified Permission Registry
const ALL_PERMISSIONS = [];
MODULES.forEach(mod => {
  CRUD_ACTIONS.forEach(act => {
    ALL_PERMISSIONS.push(`${mod.id}.${act}`);
  });
});
ADVANCED_PERMISSIONS.forEach(adv => {
  if (!ALL_PERMISSIONS.includes(adv.id)) {
    ALL_PERMISSIONS.push(adv.id);
  }
});

// Synonym/Alias Mapping for legacy or alternate keys
const PERMISSION_ALIASES = {
  // read -> view
  'dashboard.read': 'dashboard.view',
  'products.read': 'products.view',
  'products.update': 'products.edit',
  'categories.manage': 'categories.view',
  'inventory.read': 'inventory.view',
  'purchases.manage': 'purchases.view',
  'suppliers.manage': 'suppliers.view',
  'orders.read': 'orders.view',
  'invoices.read': 'invoices.view',
  'customers.read': 'customers.view',
  'delivery.manage': 'delivery.view',
  'banners.manage': 'banners.view',
  'coupons.manage': 'coupons.view',
  'offers.manage': 'coupons.view',
  'chat.read': 'chat.view',
  'faq.manage': 'chat.view',
  'website.settings.manage': 'settings.view',
  'marketing.tracking.read': 'banners.view',
  'marketing.tracking.update': 'banners.edit'
};

/**
 * Normalizes a permission key or alias to the canonical permission ID
 */
function normalizePermission(perm) {
  if (!perm) return perm;
  return PERMISSION_ALIASES[perm] || perm;
}

// 7 Default Pre-Configured Roles
const DEFAULT_ROLES = [
  {
    name: 'Super Admin',
    slug: 'super_admin',
    description: 'Complete unrestricted access across all business modules, financial metrics, and user management.',
    isSystemRole: true,
    isProtected: true,
    permissions: ['*'] // Wildcard granting all permissions
  },
  {
    name: 'Manager',
    slug: 'manager',
    description: 'Store operations supervisor. Access to sales, orders, products, customers, and operational reporting.',
    isSystemRole: true,
    isProtected: false,
    permissions: [
      'dashboard.view',
      'pos.view', 'pos.create', 'pos.edit',
      'orders.view', 'orders.create', 'orders.edit', 'orders.confirm', 'orders.cancel',
      'invoices.view', 'invoices.create', 'invoices.edit', 'invoices.price_override', 'invoices.print',
      'tracking.view', 'tracking.edit',
      'products.view', 'products.create', 'products.edit',
      'inventory.view', 'inventory.edit', 'inventory.adjust',
      'categories.view', 'categories.create', 'categories.edit',
      'attributes.view', 'attributes.create', 'attributes.edit',
      'customers.view', 'customers.create', 'customers.edit', 'customers.export',
      'chat.view', 'chat.create', 'chat.edit', 'chat.reply',
      'messages.view', 'messages.edit',
      'reviews.view', 'reviews.edit',
      'banners.view', 'banners.edit',
      'coupons.view', 'coupons.create', 'coupons.edit',
      'pages.view', 'pages.edit',
      'sales_report.view', 'reports.read',
      'suppliers.view', 'purchases.view',
      'delivery.view', 'delivery.edit'
    ]
  },
  {
    name: 'Accountant',
    slug: 'accountant',
    description: 'Financial management specialist with access to cashbooks, bank ledgers, journal entries, expenses, and P&L.',
    isSystemRole: true,
    isProtected: false,
    permissions: [
      'dashboard.view',
      'orders.view',
      'invoices.view', 'invoices.print',
      'inventory.view', 'inventory.cost.read',
      'cashbook.view', 'cashbook.create', 'cashbook.edit',
      'bank.view', 'bank.create', 'bank.edit',
      'mfs.view', 'mfs.create', 'mfs.edit',
      'expenses.view', 'expenses.create', 'expenses.edit', 'expenses.delete', 'finance.expense.create',
      'suppliers.view', 'suppliers.create', 'suppliers.edit',
      'purchases.view', 'purchases.create', 'purchases.edit',
      'cod.view', 'cod.create', 'cod.edit', 'finance.cod.settle',
      'journal.view', 'journal.create', 'finance.transaction.reverse',
      'pl_report.view', 'finance.profit.read',
      'sales_report.view', 'finance.income.read', 'reports.read', 'reports.export',
      'balance_sheet.view', 'finance.balance.read'
    ]
  },
  {
    name: 'Sales Executive',
    slug: 'sales_executive',
    description: 'Staff member creating manual orders, POS tickets, managing shipments, and tracking sales without financial access.',
    isSystemRole: true,
    isProtected: false,
    permissions: [
      'dashboard.view',
      'pos.view', 'pos.create',
      'orders.view', 'orders.create', 'orders.edit', 'orders.confirm',
      'invoices.view', 'invoices.create', 'invoices.print',
      'tracking.view', 'tracking.edit',
      'products.view',
      'inventory.view',
      'customers.view', 'customers.create',
      'chat.view', 'chat.create', 'chat.edit', 'chat.reply',
      'messages.view'
    ]
  },
  {
    name: 'Inventory Manager',
    slug: 'inventory_manager',
    description: 'Warehouse supervisor controlling stock counts, product catalog, purchases, and supplier orders.',
    isSystemRole: true,
    isProtected: false,
    permissions: [
      'dashboard.view',
      'products.view', 'products.create', 'products.edit', 'products.delete',
      'inventory.view', 'inventory.create', 'inventory.edit', 'inventory.adjust', 'inventory.cost.read',
      'categories.view', 'categories.create', 'categories.edit',
      'attributes.view', 'attributes.create', 'attributes.edit',
      'suppliers.view', 'suppliers.create', 'suppliers.edit',
      'purchases.view', 'purchases.create', 'purchases.edit'
    ]
  },
  {
    name: 'Customer Support',
    slug: 'customer_support',
    description: 'Frontline agent assisting shoppers via Live Chat, reviewing inquiries, and checking order tracking.',
    isSystemRole: true,
    isProtected: false,
    permissions: [
      'dashboard.view',
      'orders.view',
      'tracking.view',
      'customers.view',
      'chat.view', 'chat.create', 'chat.edit', 'chat.reply',
      'messages.view', 'messages.edit',
      'reviews.view', 'reviews.edit',
      'products.view'
    ]
  },
  {
    name: 'Marketing Executive',
    slug: 'marketing_executive',
    description: 'Promotions and marketing coordinator managing banner creatives, coupons, customer lists, and campaigns.',
    isSystemRole: true,
    isProtected: false,
    permissions: [
      'dashboard.view',
      'banners.view', 'banners.create', 'banners.edit', 'banners.delete',
      'coupons.view', 'coupons.create', 'coupons.edit', 'coupons.delete',
      'customers.view',
      'reviews.view', 'reviews.edit',
      'pages.view', 'pages.edit',
      'sales_report.view', 'reports.read'
    ]
  }
];

/**
 * Seeds default roles and ensures existing admin users have the Super Admin role assigned.
 * Crucially: NEVER overwrites customized permissions of existing roles.
 */
async function seedDefaultRoles() {
  try {
    for (const roleDef of DEFAULT_ROLES) {
      const existing = await Role.findOne({ slug: roleDef.slug });
      if (!existing) {
        await Role.create(roleDef);
        console.log(`[RBAC] Seeded default role: ${roleDef.name} (${roleDef.slug})`);
      }
    }

    // Ensure super_admin role object is found
    const superAdminRole = await Role.findOne({ slug: 'super_admin' });
    if (superAdminRole) {
      // Find all existing users with role 'admin' that have null or undefined roleId
      const adminUsers = await User.find({
        role: 'admin',
        $or: [{ roleId: null }, { roleId: { $exists: false } }]
      });

      for (const user of adminUsers) {
        user.roleId = superAdminRole._id;
        await user.save();
        console.log(`[RBAC] Linked existing administrator '${user.email || user.name}' to Super Admin role.`);
      }
    }
  } catch (err) {
    console.error('[RBAC] Error seeding default roles:', err.message);
  }
}

module.exports = {
  MODULES,
  CRUD_ACTIONS,
  ADVANCED_PERMISSIONS,
  ALL_PERMISSIONS,
  PERMISSION_ALIASES,
  normalizePermission,
  DEFAULT_ROLES,
  seedDefaultRoles
};
