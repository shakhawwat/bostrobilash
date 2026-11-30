const { User, Role } = require('../models');
const { normalizePermission } = require('../utils/rbacSeed');

/**
 * Ensures request is from an active authenticated admin and loads fresh roles & permissions in real-time.
 */
const requireAdminAuth = async (req, res, next) => {
  try {
    if (!req.session || !req.session.adminId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized access. Please log in.'
      });
    }

    if (req.session.adminRole !== 'admin') {
      req.session.destroy(() => {});
      return res.status(403).json({
        success: false,
        message: 'Admin access required.'
      });
    }

    // Verify user exists and is still active
    const adminUser = await User.findById(req.session.adminId)
      .select('name email phone isActive role roleId tokenVersion mustChangePassword')
      .populate('roleId');

    if (!adminUser || !adminUser.isActive || adminUser.role !== 'admin') {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated or deleted.'
      });
    }

    // Check session token version (instant session revocation / logout invalidation)
    const sessionTokenVersion = req.session.tokenVersion !== undefined ? req.session.tokenVersion : 0;
    const userTokenVersion = adminUser.tokenVersion || 0;
    if (sessionTokenVersion < userTokenVersion) {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Your session has been revoked or expired. Please log in again.'
      });
    }

    // Resolve user's permissions directly from populated role in real-time
    let permissions = [];
    let roleDetails = null;

    if (adminUser.roleId) {
      roleDetails = adminUser.roleId;
      permissions = Array.isArray(roleDetails.permissions) ? roleDetails.permissions : [];
    } else {
      // Fallback for legacy admin without roleId: find super_admin
      const superRole = await Role.findOne({ slug: 'super_admin' });
      if (superRole) {
        adminUser.roleId = superRole._id;
        await adminUser.save();
        roleDetails = superRole;
        permissions = superRole.permissions;
      } else {
        permissions = ['*'];
      }
    }

    req.admin = adminUser;
    req.adminPermissions = permissions;
    req.adminRole = roleDetails;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * RBAC Permission Guard Middleware
 * Enforces default-deny access control.
 * Supports wildcard '*' (Super Admin).
 * Accepts one or multiple permission strings.
 * Supports normalized permission aliases.
 * Usage: requirePermission('orders.view') or requirePermission('orders.edit')
 */
const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    // If no specific permission specified, allow
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return next();
    }

    const userPerms = req.adminPermissions || [];

    // Super Admin wildcard access
    if (userPerms.includes('*')) {
      return next();
    }

    // Check if user has ALL of the requested permissions (evaluating normalization)
    const hasAccess = requiredPermissions.every(perm => {
      const canonical = normalizePermission(perm);
      return userPerms.includes(canonical) || userPerms.includes(perm);
    });

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Access Denied: You do not have permission to perform this action.',
        required: requiredPermissions
      });
    }

    next();
  };
};

/**
 * Check if user has permission helper (for controllers)
 */
const checkUserPermission = (req, permission) => {
  const userPerms = req.adminPermissions || [];
  if (userPerms.includes('*')) return true;
  const canonical = normalizePermission(permission);
  return userPerms.includes(canonical) || userPerms.includes(permission);
};

/**
 * Verifies CSRF token for mutating requests (POST, PUT, PATCH, DELETE)
 */
const verifyCsrfToken = (req, res, next) => {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  const clientToken = req.headers['x-csrf-token'];
  const sessionToken = req.session ? req.session.csrfToken : null;

  if (!clientToken || !sessionToken || clientToken !== sessionToken) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired security token (CSRF). Please refresh and try again.'
    });
  }

  next();
};

module.exports = {
  requireAdminAuth,
  requirePermission,
  checkUserPermission,
  verifyCsrfToken
};
