/**
 * Role-Based Access Control (RBAC) Controller
 * Manages Team Members, Roles & Permissions, and Activity Logs
 * Bostrobilash E-Commerce Platform
 */

const mongoose = require('mongoose');
const { User, Role, ActivityLog, Order } = require('../models');
const { MODULES, CRUD_ACTIONS, ADVANCED_PERMISSIONS, ALL_PERMISSIONS } = require('../utils/rbacSeed');
const { logActivity } = require('../utils/activityLogger');

// ==========================================
// 1. PERMISSIONS REGISTRY
// ==========================================

/**
 * GET /api/v1/admin/rbac/permissions
 * Returns structured metadata of all available modules and permissions
 */
exports.getPermissionsRegistry = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      modules: MODULES,
      crudActions: CRUD_ACTIONS,
      advancedPermissions: ADVANCED_PERMISSIONS,
      allPermissions: ALL_PERMISSIONS
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// 2. ROLES MANAGEMENT
// ==========================================

/**
 * GET /api/v1/admin/rbac/roles
 * List all configured roles with member count
 */
exports.getRoles = async (req, res, next) => {
  try {
    const roles = await Role.find().sort({ isProtected: -1, isSystemRole: -1, createdAt: 1 });

    // Aggregate member count per role
    const memberCounts = await User.aggregate([
      { $match: { role: 'admin' } },
      { $group: { _id: '$roleId', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    memberCounts.forEach(item => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    const enrichedRoles = roles.map(role => ({
      _id: role._id,
      name: role.name,
      slug: role.slug,
      description: role.description,
      permissions: role.permissions,
      isSystemRole: role.isSystemRole,
      isProtected: role.isProtected,
      isActive: role.isActive,
      membersCount: countMap[role._id.toString()] || 0,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt
    }));

    return res.status(200).json({
      success: true,
      roles: enrichedRoles
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/admin/rbac/roles
 * Create a new custom role
 */
exports.createRole = async (req, res, next) => {
  try {
    const { name, description, permissions } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Role name is required.' });
    }

    const trimmedName = name.trim();
    const slug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

    const existing = await Role.findOne({ $or: [{ name: trimmedName }, { slug }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A role with this name already exists.' });
    }

    const role = await Role.create({
      name: trimmedName,
      slug,
      description: description ? description.trim() : '',
      permissions: Array.isArray(permissions) ? permissions : [],
      isSystemRole: false,
      isProtected: false,
      isActive: true
    });

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'roles',
      action: 'create',
      entityId: role._id,
      entityName: role.name,
      description: `Created custom role '${role.name}' with ${role.permissions.length} permissions`,
      req
    });

    return res.status(201).json({
      success: true,
      message: 'Role created successfully',
      role
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/v1/admin/rbac/roles/:id
 * Update an existing role's name, description, or permissions
 */
exports.updateRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, permissions, isActive } = req.body;

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found.' });
    }

    // Super Admin role protections: cannot alter protected system status or wildcard
    if (role.isProtected && role.slug === 'super_admin') {
      if (permissions && (!permissions.includes('*') || permissions.length < 1)) {
        return res.status(400).json({
          success: false,
          message: 'The Super Admin role must retain full wildcard access (*).'
        });
      }
      if (isActive === false) {
        return res.status(400).json({
          success: false,
          message: 'The Super Admin role cannot be deactivated.'
        });
      }
    }

    const previousState = {
      name: role.name,
      description: role.description,
      permissions: [...role.permissions],
      isActive: role.isActive
    };

    if (name && name.trim()) {
      role.name = name.trim();
    }
    if (description !== undefined) {
      role.description = description ? description.trim() : '';
    }
    if (Array.isArray(permissions)) {
      role.permissions = permissions;
    }
    if (typeof isActive === 'boolean' && !role.isProtected) {
      role.isActive = isActive;
    }

    await role.save();

    // Increment tokenVersion for all users assigned to this role so their sessions/permissions refresh immediately
    await User.updateMany({ roleId: role._id, role: 'admin' }, { $inc: { tokenVersion: 1 } });

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'roles',
      action: 'update',
      entityId: role._id,
      entityName: role.name,
      description: `Updated role '${role.name}' permissions and properties`,
      changes: { previous: previousState, updated: { name: role.name, permissions: role.permissions, isActive: role.isActive } },
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Role updated successfully',
      role
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/v1/admin/rbac/roles/:id
 * Delete a custom role (protected & system roles cannot be deleted; cannot delete if members assigned)
 */
exports.deleteRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const role = await Role.findById(id);

    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found.' });
    }

    if (role.isProtected) {
      return res.status(400).json({
        success: false,
        message: 'This role is system-protected and cannot be deleted.'
      });
    }

    // Check if any team members are currently assigned to this role
    const assignedCount = await User.countDocuments({ roleId: role._id, role: 'admin' });
    if (assignedCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete role '${role.name}' because ${assignedCount} team member(s) are assigned to it. Reassign them first.`
      });
    }

    await Role.findByIdAndDelete(id);

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'roles',
      action: 'delete',
      entityId: role._id,
      entityName: role.name,
      description: `Deleted role '${role.name}'`,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Role deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/admin/rbac/roles/:id/duplicate
 * Duplicate an existing role
 */
exports.duplicateRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sourceRole = await Role.findById(id);

    if (!sourceRole) {
      return res.status(404).json({ success: false, message: 'Source role not found.' });
    }

    let baseName = `${sourceRole.name} (Copy)`;
    let trimmedName = baseName;
    let counter = 1;

    while (await Role.findOne({ name: trimmedName })) {
      counter++;
      trimmedName = `${sourceRole.name} (Copy ${counter})`;
    }

    const slug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

    const newRole = await Role.create({
      name: trimmedName,
      slug,
      description: `Copy of ${sourceRole.name}. ${sourceRole.description || ''}`.trim(),
      permissions: [...sourceRole.permissions],
      isSystemRole: false,
      isProtected: false,
      isActive: true
    });

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'roles',
      action: 'duplicate',
      entityId: newRole._id,
      entityName: newRole.name,
      description: `Duplicated role '${sourceRole.name}' into '${newRole.name}'`,
      req
    });

    return res.status(201).json({
      success: true,
      message: 'Role duplicated successfully',
      role: newRole
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// 3. TEAM MEMBERS (USERS) MANAGEMENT
// ==========================================

/**
 * GET /api/v1/admin/rbac/users
 * List all admin team members with pagination, role & status filtering, search
 */
exports.getUsers = async (req, res, next) => {
  try {
    const { roleId, status, search, page = 1, limit = 50 } = req.query;

    const query = { role: 'admin' };

    if (roleId) {
      query.roleId = roleId;
    }

    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { name: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
        { phone: { $regex: term, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-passwordHash')
        .populate('roleId', 'name slug permissions isProtected isSystemRole')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/admin/rbac/users
 * Add a new team member
 */
exports.createUser = async (req, res, next) => {
  try {
    const { name, email, phone, roleId, temporaryPassword, mustChangePassword = true } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required.' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }
    if (!temporaryPassword || temporaryPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Temporary password must be at least 8 characters long.'
      });
    }

    const sanitizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: sanitizedEmail });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A user account with this email address already exists.'
      });
    }

    // Validate role
    let assignedRoleId = roleId;
    if (!assignedRoleId) {
      const defaultRole = await Role.findOne({ slug: 'sales_executive' });
      assignedRoleId = defaultRole ? defaultRole._id : null;
    } else {
      const roleExists = await Role.findById(assignedRoleId);
      if (!roleExists) {
        return res.status(400).json({ success: false, message: 'Selected role does not exist.' });
      }
    }

    const passwordHash = await User.hashPassword(temporaryPassword);

    const newUser = await User.create({
      name: name.trim(),
      email: sanitizedEmail,
      phone: phone ? phone.trim() : null,
      passwordHash,
      role: 'admin', // Always 'admin' in User model for backend admin access
      roleId: assignedRoleId,
      mustChangePassword: Boolean(mustChangePassword),
      tokenVersion: 0,
      isActive: true
    });

    const populatedUser = await User.findById(newUser._id)
      .select('-passwordHash')
      .populate('roleId', 'name slug permissions');

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'users',
      action: 'create',
      entityId: newUser._id,
      entityName: newUser.name,
      description: `Created new team member account for '${newUser.name}' (${newUser.email})`,
      req
    });

    return res.status(201).json({
      success: true,
      message: 'Team member account created successfully',
      user: populatedUser
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/v1/admin/rbac/users/:id
 * Update team member details (name, phone, roleId)
 */
exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, roleId, email } = req.body;

    const user = await User.findById(id).populate('roleId');
    if (!user || user.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    // If changing role away from Super Admin, verify we don't demote the LAST Super Admin
    if (roleId && String(roleId) !== String(user.roleId?._id)) {
      if (user.roleId?.slug === 'super_admin') {
        const superAdminRole = await Role.findOne({ slug: 'super_admin' });
        const activeSuperAdmins = await User.countDocuments({
          roleId: superAdminRole._id,
          role: 'admin',
          isActive: true
        });

        if (activeSuperAdmins <= 1) {
          return res.status(400).json({
            success: false,
            message: 'Cannot change the role of the last active Super Admin. Create or promote another Super Admin first.'
          });
        }
      }

      const newRole = await Role.findById(roleId);
      if (!newRole) {
        return res.status(400).json({ success: false, message: 'Selected role does not exist.' });
      }
      user.roleId = newRole._id;
    }

    if (name && name.trim()) user.name = name.trim();
    if (phone !== undefined) user.phone = phone ? phone.trim() : null;

    if (email && email.trim()) {
      const sanitizedEmail = email.toLowerCase().trim();
      if (sanitizedEmail !== user.email) {
        const existing = await User.findOne({ email: sanitizedEmail });
        if (existing) {
          return res.status(400).json({ success: false, message: 'Email already in use by another account.' });
        }
        user.email = sanitizedEmail;
      }
    }

    await user.save();

    const updatedUser = await User.findById(user._id)
      .select('-passwordHash')
      .populate('roleId', 'name slug permissions');

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'users',
      action: 'update',
      entityId: user._id,
      entityName: user.name,
      description: `Updated profile details for team member '${user.name}'`,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Team member updated successfully',
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/admin/rbac/users/:id/status
 * Activate or Deactivate team member account
 */
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await User.findById(id).populate('roleId');
    if (!user || user.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    // Prevent deactivating own account
    if (String(user._id) === String(req.admin._id) && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.'
      });
    }

    // Prevent deactivating the last Super Admin
    if (isActive === false && user.roleId?.slug === 'super_admin') {
      const superAdminRole = await Role.findOne({ slug: 'super_admin' });
      const activeSuperAdmins = await User.countDocuments({
        roleId: superAdminRole._id,
        role: 'admin',
        isActive: true
      });

      if (activeSuperAdmins <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot deactivate the last active Super Admin account.'
        });
      }
    }

    user.isActive = Boolean(isActive);

    // If deactivating, increment tokenVersion to revoke active sessions immediately
    if (!user.isActive) {
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      // Also clean up MongoDB session store directly
      try {
        const db = mongoose.connection.db;
        await db.collection('admin_sessions').deleteMany({
          'session': { $regex: `"adminId":"${user._id.toString()}"` }
        });
      } catch (sessErr) {
        // Non-blocking fallback
      }
    }

    await user.save();

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'users',
      action: user.isActive ? 'activate' : 'deactivate',
      entityId: user._id,
      entityName: user.name,
      description: `${user.isActive ? 'Activated' : 'Deactivated'} team member account '${user.name}'`,
      req
    });

    return res.status(200).json({
      success: true,
      message: `Team member ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      isActive: user.isActive
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/admin/rbac/users/:id/reset-password
 * Reset employee password with optional mustChangePassword flag
 */
exports.resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword, mustChangePassword = true } = req.body;

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    const user = await User.findById(id);
    if (!user || user.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.mustChangePassword = Boolean(mustChangePassword);
    user.tokenVersion = (user.tokenVersion || 0) + 1; // Revoke existing sessions

    await user.save();

    // Invalidate sessions in MongoDB session store
    try {
      const db = mongoose.connection.db;
      await db.collection('admin_sessions').deleteMany({
        'session': { $regex: `"adminId":"${user._id.toString()}"` }
      });
    } catch (e) {}

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'users',
      action: 'reset_password',
      entityId: user._id,
      entityName: user.name,
      description: `Reset password for team member '${user.name}' (force change: ${user.mustChangePassword})`,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully. Active sessions for this user have been terminated.'
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/admin/rbac/users/:id/revoke-sessions
 * Instantly revoke all active sessions for a team member
 */
exports.revokeUserSessions = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user || user.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Remove from admin_sessions collection
    try {
      const db = mongoose.connection.db;
      await db.collection('admin_sessions').deleteMany({
        'session': { $regex: `"adminId":"${user._id.toString()}"` }
      });
    } catch (e) {}

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'users',
      action: 'revoke_sessions',
      entityId: user._id,
      entityName: user.name,
      description: `Revoked all active sessions for team member '${user.name}'`,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'All active sessions for this team member have been revoked.'
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/v1/admin/rbac/users/:id
 * Delete a team member or prevent if referenced by orders/invoices
 */
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).populate('roleId');
    if (!user || user.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    // Prevent deleting own account
    if (String(user._id) === String(req.admin._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.'
      });
    }

    // Prevent deleting last active Super Admin
    if (user.roleId?.slug === 'super_admin') {
      const superAdminRole = await Role.findOne({ slug: 'super_admin' });
      const activeSuperAdmins = await User.countDocuments({
        roleId: superAdminRole._id,
        role: 'admin',
        isActive: true
      });

      if (activeSuperAdmins <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last Super Admin account.'
        });
      }
    }

    // Check if user has referenced historical transactions (activity logs, orders)
    const [hasOrders, hasActivity] = await Promise.all([
      Order.findOne({ adminCreatedBy: user._id }),
      ActivityLog.findOne({ userId: user._id })
    ]);

    if (hasOrders || hasActivity) {
      // Deactivate instead of hard delete to preserve historical integrity
      user.isActive = false;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      await user.save();

      logActivity({
        userId: req.admin._id,
        userName: req.admin.name,
        module: 'users',
        action: 'deactivate_instead_of_delete',
        entityId: user._id,
        entityName: user.name,
        description: `Soft-deactivated '${user.name}' to preserve historical audit trail`,
        req
      });

      return res.status(200).json({
        success: true,
        action: 'deactivated',
        message: `User '${user.name}' has historical sales or audit records and was deactivated instead of permanently deleted to preserve transaction integrity.`
      });
    }

    await User.findByIdAndDelete(id);

    logActivity({
      userId: req.admin._id,
      userName: req.admin.name,
      module: 'users',
      action: 'delete',
      entityId: user._id,
      entityName: user.name,
      description: `Permanently deleted team member '${user.name}'`,
      req
    });

    return res.status(200).json({
      success: true,
      action: 'deleted',
      message: 'Team member deleted permanently.'
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// 4. ACTIVITY HISTORY & AUDIT LOGS
// ==========================================

/**
 * GET /api/v1/admin/rbac/activity
 * Search and filter audit activity logs
 */
exports.getActivityLogs = async (req, res, next) => {
  try {
    const { module: modFilter, action, userId, startDate, endDate, search, page = 1, limit = 50 } = req.query;

    const query = {};

    if (modFilter) {
      query.module = modFilter;
    }
    if (action) {
      query.action = action;
    }
    if (userId) {
      query.userId = userId;
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }
    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { userName: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { entityName: { $regex: term, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      ActivityLog.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      logs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
};
