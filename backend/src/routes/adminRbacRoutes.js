/**
 * RBAC Routes - Team Members, Roles & Permissions, and Activity Logs
 * Bostrobilash E-Commerce Platform
 */

const express = require('express');
const router = express.Router();
const adminRbacController = require('../controllers/adminRbacController');
const { requireAdminAuth, requirePermission, verifyCsrfToken } = require('../middleware/authMiddleware');

// All RBAC routes require active admin authentication
router.use(requireAdminAuth);

// 1. Permissions Registry (requires roles or users view permission)
router.get(
  '/permissions',
  requirePermission('roles.view'),
  adminRbacController.getPermissionsRegistry
);

// 2. Roles Management
router.get(
  '/roles',
  requirePermission('roles.view'),
  adminRbacController.getRoles
);

router.post(
  '/roles',
  requirePermission('roles.create'),
  verifyCsrfToken,
  adminRbacController.createRole
);

router.post(
  '/roles/:id/duplicate',
  requirePermission('roles.create'),
  verifyCsrfToken,
  adminRbacController.duplicateRole
);

router.put(
  '/roles/:id',
  requirePermission('roles.edit'),
  verifyCsrfToken,
  adminRbacController.updateRole
);

router.delete(
  '/roles/:id',
  requirePermission('roles.delete'),
  verifyCsrfToken,
  adminRbacController.deleteRole
);

// 3. Team Members (Users) Management
router.get(
  '/users',
  requirePermission('users.view'),
  adminRbacController.getUsers
);

router.post(
  '/users',
  requirePermission('users.create'),
  verifyCsrfToken,
  adminRbacController.createUser
);

router.put(
  '/users/:id',
  requirePermission('users.edit'),
  verifyCsrfToken,
  adminRbacController.updateUser
);

router.patch(
  '/users/:id/status',
  requirePermission('users.edit'),
  verifyCsrfToken,
  adminRbacController.toggleUserStatus
);

router.post(
  '/users/:id/reset-password',
  requirePermission('users.edit'),
  verifyCsrfToken,
  adminRbacController.resetUserPassword
);

router.post(
  '/users/:id/revoke-sessions',
  requirePermission('users.edit'),
  verifyCsrfToken,
  adminRbacController.revokeUserSessions
);

router.delete(
  '/users/:id',
  requirePermission('users.delete'),
  verifyCsrfToken,
  adminRbacController.deleteUser
);

// 4. Activity Logs & Audit History
router.get(
  '/activity',
  requirePermission('activity.view'),
  adminRbacController.getActivityLogs
);

module.exports = router;
