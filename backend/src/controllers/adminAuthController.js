const crypto = require('crypto');
const { User, Role } = require('../models');
const { logActivity } = require('../utils/activityLogger');

/**
 * GET /api/v1/admin/auth/csrf
 * Generates and returns a session CSRF token
 */
exports.getCsrfToken = (req, res) => {
  if (!req.session) {
    return res.status(500).json({ success: false, message: 'Session not active' });
  }

  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  }

  return res.status(200).json({
    success: true,
    csrfToken: req.session.csrfToken
  });
};

/**
 * Helper to resolve user's role and permissions
 */
async function resolveUserRoleAndPermissions(user) {
  let role = null;
  let permissions = [];

  if (user.roleId) {
    role = await Role.findById(user.roleId);
  }

  if (!role) {
    role = await Role.findOne({ slug: 'super_admin' });
    if (role && !user.roleId) {
      user.roleId = role._id;
      await user.save();
    }
  }

  if (role) {
    permissions = Array.isArray(role.permissions) ? role.permissions : [];
  } else {
    permissions = ['*'];
  }

  return { role, permissions };
}

/**
 * POST /api/v1/admin/auth/login
 * Authenticates admin and establishes a secure session
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Both email and password are required.'
      });
    }

    const sanitizedEmail = String(email).toLowerCase().trim();
    const adminUser = await User.findOne({ email: sanitizedEmail })
      .select('+passwordHash')
      .populate('roleId');

    // Reject non-existent accounts, non-admin accounts, or invalid passwords generically
    if (!adminUser || adminUser.role !== 'admin') {
      logActivity({
        userName: sanitizedEmail,
        module: 'auth',
        action: 'login_failed',
        description: 'Failed login attempt: account not found or invalid role',
        result: 'failure',
        req
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const isMatch = await adminUser.comparePassword(password);
    if (!isMatch) {
      logActivity({
        userId: adminUser._id,
        userName: adminUser.name,
        module: 'auth',
        action: 'login_failed',
        description: 'Failed login attempt: incorrect password',
        result: 'failure',
        req
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Reject inactive admin accounts
    if (!adminUser.isActive) {
      logActivity({
        userId: adminUser._id,
        userName: adminUser.name,
        module: 'auth',
        action: 'login_rejected',
        description: 'Login rejected: account is deactivated',
        result: 'failure',
        req
      });
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact the administrator.'
      });
    }

    const { role, permissions } = await resolveUserRoleAndPermissions(adminUser);

    // Regenerate session to prevent session fixation attacks
    req.session.regenerate(async (err) => {
      if (err) return next(err);

      req.session.adminId = adminUser._id.toString();
      req.session.adminRole = adminUser.role;
      req.session.tokenVersion = adminUser.tokenVersion || 0;
      req.session.csrfToken = crypto.randomBytes(24).toString('hex');

      // Update last login timestamp
      adminUser.lastLoginAt = new Date();
      await adminUser.save();

      logActivity({
        userId: adminUser._id,
        userName: adminUser.name,
        module: 'auth',
        action: 'login',
        description: `User '${adminUser.name}' (${adminUser.email}) logged in successfully`,
        result: 'success',
        req
      });

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        admin: {
          id: adminUser._id,
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role,
          roleDetails: role ? {
            id: role._id,
            name: role.name,
            slug: role.slug
          } : null,
          permissions,
          mustChangePassword: Boolean(adminUser.mustChangePassword)
        },
        csrfToken: req.session.csrfToken
      });
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/admin/auth/me
 * Restores session & returns current authenticated admin profile with RBAC permissions
 */
exports.getMe = async (req, res, next) => {
  try {
    if (!req.session || !req.session.adminId) {
      return res.status(401).json({
        success: false,
        message: 'Not logged in'
      });
    }

    const adminUser = await User.findById(req.session.adminId).populate('roleId');
    if (!adminUser || !adminUser.isActive || adminUser.role !== 'admin') {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Session invalid'
      });
    }

    // Verify tokenVersion
    const sessionTokenVersion = req.session.tokenVersion !== undefined ? req.session.tokenVersion : 0;
    if (sessionTokenVersion < (adminUser.tokenVersion || 0)) {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Session has been revoked'
      });
    }

    const { role, permissions } = await resolveUserRoleAndPermissions(adminUser);

    return res.status(200).json({
      success: true,
      admin: {
        id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        phone: adminUser.phone,
        role: adminUser.role,
        roleDetails: role ? {
          id: role._id,
          name: role.name,
          slug: role.slug
        } : null,
        permissions,
        mustChangePassword: Boolean(adminUser.mustChangePassword),
        lastLoginAt: adminUser.lastLoginAt
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/admin/auth/logout
 * Destroys session and clears cookie
 */
exports.logout = (req, res) => {
  const cookieName = process.env.SESSION_COOKIE_NAME || 'bb_admin_session';

  if (!req.session) {
    res.clearCookie(cookieName);
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  }

  const userId = req.session.adminId;
  const userName = req.admin ? req.admin.name : 'Admin';

  req.session.destroy((err) => {
    res.clearCookie(cookieName);
    if (err) {
      return res.status(500).json({ success: false, message: 'Error during logout' });
    }

    logActivity({
      userId,
      userName,
      module: 'auth',
      action: 'logout',
      description: `User '${userName}' logged out`,
      result: 'success',
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  });
};

/**
 * POST /api/v1/admin/auth/change-password
 * Updates password with verification (supports self-update & mustChangePassword flag clearing)
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Both current password and new password are required.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    const adminUser = await User.findById(req.session.adminId).select('+passwordHash');
    if (!adminUser) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    const isMatch = await adminUser.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.'
      });
    }

    adminUser.passwordHash = await User.hashPassword(newPassword);
    adminUser.mustChangePassword = false;
    await adminUser.save();

    logActivity({
      userId: adminUser._id,
      userName: adminUser.name,
      module: 'auth',
      action: 'change_password',
      description: `User '${adminUser.name}' updated their password`,
      result: 'success',
      req
    });

    // Regenerate session to prevent token fixation
    req.session.regenerate((err) => {
      if (err) return next(err);

      req.session.adminId = adminUser._id.toString();
      req.session.adminRole = adminUser.role;
      req.session.tokenVersion = adminUser.tokenVersion || 0;
      req.session.csrfToken = crypto.randomBytes(24).toString('hex');

      return res.status(200).json({
        success: true,
        message: 'Password changed successfully',
        csrfToken: req.session.csrfToken
      });
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/admin/status
 * Returns simple authentication status
 */
exports.getStatus = (req, res) => {
  const isAuthenticated = Boolean(
    req.session && req.session.adminId && req.session.adminRole === 'admin'
  );

  return res.status(200).json({
    success: true,
    isAuthenticated
  });
};
