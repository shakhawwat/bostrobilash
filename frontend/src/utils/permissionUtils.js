/**
 * Permission utility functions for Bostrobilash Admin Panel
 */

const PERMISSION_ALIASES = {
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

export function normalizePermission(perm) {
  if (!perm) return perm;
  return PERMISSION_ALIASES[perm] || perm;
}

/**
 * Check if the given admin user has permission for a specific action or resource
 * @param {string|string[]} requiredPermission - e.g. 'orders.view', 'invoices.price_override'
 * @param {Object} admin - Admin user object with permissions array
 * @returns {boolean}
 */
export function hasPermission(requiredPermission, admin) {
  if (!admin) return false;

  const permissions = Array.isArray(admin.permissions) ? admin.permissions : [];

  // Super Admin wildcard check
  if (permissions.includes('*')) {
    return true;
  }

  if (Array.isArray(requiredPermission)) {
    return requiredPermission.every(perm => {
      const canonical = normalizePermission(perm);
      return permissions.includes(canonical) || permissions.includes(perm);
    });
  }

  const canonical = normalizePermission(requiredPermission);
  return permissions.includes(canonical) || permissions.includes(requiredPermission);
}

/**
 * Check if admin user has at least one of the listed permissions
 */
export function hasAnyPermission(permissionList, admin) {
  if (!admin) return false;
  const permissions = Array.isArray(admin.permissions) ? admin.permissions : [];
  if (permissions.includes('*')) return true;
  if (!Array.isArray(permissionList) || permissionList.length === 0) return true;
  return permissionList.some(perm => {
    const canonical = normalizePermission(perm);
    return permissions.includes(canonical) || permissions.includes(perm);
  });
}
