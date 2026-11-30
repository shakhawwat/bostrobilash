import React from 'react';
import { hasPermission } from '../../utils/permissionUtils';

/**
 * Conditionally renders children if the authenticated admin has the required permission(s).
 *
 * Usage:
 * <PermissionGuard admin={admin} permission="users.create">
 *   <button>Add Team Member</button>
 * </PermissionGuard>
 */
export default function PermissionGuard({ admin, permission, fallback = null, children }) {
  if (hasPermission(permission, admin)) {
    return <>{children}</>;
  }
  return fallback;
}
