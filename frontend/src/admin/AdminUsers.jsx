import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Search,
  Shield,
  KeyRound,
  LogOut,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trash2,
  Edit,
  RefreshCw,
  Phone,
  Mail,
  Lock
} from 'lucide-react';
import adminRbacService from '../services/adminRbacService';
import adminAuthService from '../services/adminAuthService';
import PermissionGuard from './components/PermissionGuard';
import { hasPermission } from '../utils/permissionUtils';

// Role color style helper matching Phase 18 design specification
const getRoleBadgeStyle = (slug = '', name = '') => {
  const s = (slug || '').toLowerCase();
  const n = (name || '').toLowerCase();
  if (s.includes('super_admin') || n.includes('super admin')) {
    return { backgroundColor: '#F5EBEE', color: '#650D23', border: '1px solid #FECDD3' };
  }
  if (s.includes('manager') || n.includes('manager')) {
    return { backgroundColor: '#EEF0FF', color: '#4338CA', border: '1px solid #C7D2FE' };
  }
  if (s.includes('accountant') || n.includes('accountant')) {
    return { backgroundColor: '#EAF8EE', color: '#15803D', border: '1px solid #BBF7D0' };
  }
  if (s.includes('sales') || n.includes('sales')) {
    return { backgroundColor: '#EAF1FF', color: '#2563EB', border: '1px solid #BFDBFE' };
  }
  if (s.includes('inventory') || n.includes('inventory')) {
    return { backgroundColor: '#FFF3E5', color: '#C2410C', border: '1px solid #FED7AA' };
  }
  if (s.includes('support') || n.includes('support')) {
    return { backgroundColor: '#E7F8F5', color: '#0F766E', border: '1px solid #99F6E4' };
  }
  if (s.includes('marketing') || n.includes('marketing')) {
    return { backgroundColor: '#FCEAF4', color: '#BE185D', border: '1px solid #FBCFE8' };
  }
  return { backgroundColor: '#F3ECFF', color: '#7C3AED', border: '1px solid #DDD6FE' };
};

export default function AdminUsers() {
  const { admin } = useOutletContext();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [alert, setAlert] = useState(null);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    roleId: '',
    temporaryPassword: '',
    mustChangePassword: true
  });
  const [newPassword, setNewPassword] = useState('');
  const [forceChangeOnReset, setForceChangeOnReset] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.roleId = roleFilter;
      if (statusFilter) params.status = statusFilter;

      const [usersRes, rolesRes] = await Promise.all([
        adminRbacService.getUsers(params),
        adminRbacService.getRoles()
      ]);

      if (usersRes.success) setUsers(usersRes.users || []);
      if (rolesRes.success) setRoles(rolesRes.roles || []);
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to load team members' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  // Add Member
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.createUser(formData, csrf.csrfToken);
      if (res.success) {
        setAlert({ type: 'success', message: 'Team member added successfully.' });
        setShowAddModal(false);
        setFormData({ name: '', email: '', phone: '', roleId: '', temporaryPassword: '', mustChangePassword: true });
        fetchUsers();
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to create team member' });
    } finally {
      setActionLoading(false);
    }
  };

  // Edit Member
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.updateUser(
        selectedUser._id,
        {
          name: formData.name,
          phone: formData.phone,
          roleId: formData.roleId,
          email: formData.email
        },
        csrf.csrfToken
      );
      if (res.success) {
        setAlert({ type: 'success', message: 'Team member updated successfully.' });
        setShowEditModal(false);
        fetchUsers();
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to update member' });
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle Active Status
  const handleToggleStatus = async (user) => {
    const actionName = user.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionName} "${user.name}"?`)) return;

    try {
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.toggleUserStatus(user._id, !user.isActive, csrf.csrfToken);
      if (res.success) {
        setAlert({ type: 'success', message: `User ${user.name} has been ${actionName}d.` });
        fetchUsers();
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || `Failed to ${actionName} user` });
    }
  };

  // Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.resetUserPassword(
        selectedUser._id,
        { newPassword, mustChangePassword: forceChangeOnReset },
        csrf.csrfToken
      );
      if (res.success) {
        setAlert({ type: 'success', message: `Password reset successfully for ${selectedUser.name}.` });
        setShowResetModal(false);
        setNewPassword('');
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to reset password' });
    } finally {
      setActionLoading(false);
    }
  };

  // Revoke Sessions
  const handleRevokeSessions = async (user) => {
    if (!window.confirm(`Revoke all active sessions for "${user.name}"? They will be logged out immediately.`)) return;

    try {
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.revokeUserSessions(user._id, csrf.csrfToken);
      if (res.success) {
        setAlert({ type: 'success', message: `All active sessions for ${user.name} have been revoked.` });
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to revoke sessions' });
    }
  };

  // Delete Member
  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Are you sure you want to delete "${user.name}"? If they have sales or audit records, they will be deactivated safely.`)) return;

    try {
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.deleteUser(user._id, csrf.csrfToken);
      if (res.success) {
        setAlert({ type: 'success', message: res.message });
        fetchUsers();
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to delete team member' });
    }
  };

  const openEdit = (user) => {
    setSelectedUser(user);
    setFormData({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      roleId: user.roleId?._id || '',
      temporaryPassword: '',
      mustChangePassword: false
    });
    setShowEditModal(true);
  };

  const openReset = (user) => {
    setSelectedUser(user);
    setNewPassword('');
    setForceChangeOnReset(true);
    setShowResetModal(true);
  };

  return (
    <div className="bb-admin-page p-3 p-md-4">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1" style={{ color: '#1F2937' }}>Team Members</h2>
          <p className="text-muted mb-0" style={{ fontSize: '15px' }}>
            Manage administrative employee accounts, role assignments, and login access.
          </p>
        </div>

        <PermissionGuard admin={admin} permission="users.create">
          <button
            type="button"
            className="btn d-inline-flex align-items-center gap-2"
            style={{
              backgroundColor: '#650D23',
              color: '#FFFFFF',
              borderRadius: '8px',
              padding: '10px 18px',
              fontWeight: '600'
            }}
            onClick={() => {
              setFormData({ name: '', email: '', phone: '', roleId: roles[0]?._id || '', temporaryPassword: '', mustChangePassword: true });
              setShowAddModal(true);
            }}
          >
            <UserPlus size={18} />
            <span>Add Team Member</span>
          </button>
        </PermissionGuard>
      </div>

      {/* Alert banner */}
      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show mb-4`} role="alert">
          <div className="d-flex align-items-center gap-2">
            {alert.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{alert.message}</span>
          </div>
          <button type="button" className="btn-close" onClick={() => setAlert(null)} aria-label="Close"></button>
        </div>
      )}

      {/* Filters Card */}
      <div className="card shadow-sm border-0 mb-4" style={{ borderRadius: '10px', backgroundColor: '#FFFFFF' }}>
        <div className="card-body p-3">
          <div className="row g-2 align-items-center">
            <div className="col-12 col-md-5">
              <form onSubmit={handleSearch} className="position-relative">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by name, email, or phone..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ height: '46px', paddingLeft: '40px', borderRadius: '8px' }}
                />
                <Search size={18} className="text-muted position-absolute" style={{ left: '14px', top: '14px' }} />
              </form>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{ height: '46px', borderRadius: '8px' }}
              >
                <option value="">All Roles</option>
                {roles.map(r => (
                  <option key={r._id} value={r._id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ height: '46px', borderRadius: '8px' }}
              >
                <option value="">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>
            <div className="col-12 col-md-2 text-md-end">
              <button
                type="button"
                className="btn btn-outline-secondary w-100 d-inline-flex align-items-center justify-content-center gap-2"
                onClick={fetchUsers}
                style={{ height: '46px', borderRadius: '8px' }}
              >
                <RefreshCw size={16} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card shadow-sm border-0" style={{ borderRadius: '10px', backgroundColor: '#FFFFFF' }}>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: '#FAF8F5', borderBottom: '1px solid #E5E7EB' }}>
                <tr>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>MEMBER</th>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>CONTACT</th>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>ROLE</th>
                  <th className="px-3 py-3 text-center" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>STATUS</th>
                  <th className="px-3 py-3 text-center" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>LAST LOGIN</th>
                  <th className="px-3 py-3 text-end" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">
                      <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                      Loading team members...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">
                      <Users size={32} className="mb-2 d-block mx-auto text-secondary opacity-50" />
                      No team members match your criteria.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = String(u._id) === String(admin?.id || admin?._id);
                    const isSuper = u.roleId?.slug === 'super_admin';

                    return (
                      <tr key={u._id}>
                        <td className="px-3 py-3">
                          <div className="d-flex align-items-center gap-3">
                            <div
                              className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                              style={{
                                width: '40px',
                                height: '40px',
                                backgroundColor: isSuper ? '#FEF3C7' : '#E0E7FF',
                                color: isSuper ? '#92400E' : '#3730A3',
                                fontSize: '15px'
                              }}
                            >
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="fw-bold" style={{ color: '#1F2937' }}>
                                {u.name}
                                {isSelf && <span className="badge bg-secondary ms-2" style={{ fontSize: '10px' }}>You</span>}
                              </div>
                              <div className="text-muted small">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="small text-secondary">{u.phone || 'No phone set'}</div>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className="badge d-inline-flex align-items-center gap-1"
                            style={{
                              ...getRoleBadgeStyle(u.roleId?.slug),
                              fontWeight: '600',
                              fontSize: '12px',
                              padding: '6px 10px',
                              borderRadius: '6px'
                            }}
                          >
                            <Shield size={13} />
                            {u.roleId?.name || 'Standard Admin'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          {u.isActive ? (
                            <span className="badge bg-success-subtle text-success px-2 py-1" style={{ borderRadius: '6px', fontSize: '12px' }}>
                              Active
                            </span>
                          ) : (
                            <span className="badge bg-danger-subtle text-danger px-2 py-1" style={{ borderRadius: '6px', fontSize: '12px' }}>
                              Deactivated
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center text-muted small">
                          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' }) : 'Never'}
                        </td>
                        <td className="px-3 py-3 text-end">
                          <div className="btn-group btn-group-sm">
                            <PermissionGuard admin={admin} permission="users.edit">
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                title="Edit details"
                                onClick={() => openEdit(u)}
                              >
                                <Edit size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                title="Reset password"
                                onClick={() => openReset(u)}
                              >
                                <KeyRound size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-warning text-dark"
                                title="Revoke all active sessions"
                                onClick={() => handleRevokeSessions(u)}
                              >
                                <LogOut size={15} />
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  className={`btn ${u.isActive ? 'btn-outline-danger' : 'btn-outline-success'}`}
                                  title={u.isActive ? 'Deactivate account' : 'Activate account'}
                                  onClick={() => handleToggleStatus(u)}
                                >
                                  {u.isActive ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                                </button>
                              )}
                            </PermissionGuard>
                            <PermissionGuard admin={admin} permission="users.delete">
                              {!isSelf && (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger"
                                  title="Delete account"
                                  onClick={() => handleDeleteUser(u)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </PermissionGuard>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Add New Team Member</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form onSubmit={handleAddSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Mahfuzur Rahman"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Email Address *</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. mahfuz@bostrobilash.com"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Phone Number</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="e.g. +8801712345678"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Assigned Role *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.roleId}
                      onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                    >
                      <option value="">Select a Role</option>
                      {roles.map(r => (
                        <option key={r._id} value={r._id}>{r.name} - {r.description}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Temporary Password * (Min 8 chars)</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      minLength={8}
                      value={formData.temporaryPassword}
                      onChange={(e) => setFormData({ ...formData, temporaryPassword: e.target.value })}
                      placeholder="Enter a secure temporary password"
                    />
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="forcePasswordChange"
                      checked={formData.mustChangePassword}
                      onChange={(e) => setFormData({ ...formData, mustChangePassword: e.target.checked })}
                    />
                    <label className="form-check-label" htmlFor="forcePasswordChange">
                      Force user to change password on first login
                    </label>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button type="button" className="btn btn-light" onClick={() => setShowAddModal(false)}>Cancel</button>
                  <button
                    type="submit"
                    className="btn"
                    disabled={actionLoading}
                    style={{ backgroundColor: '#650D23', color: '#FFFFFF', fontWeight: '600' }}
                  >
                    {actionLoading ? 'Saving...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedUser && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Edit Team Member: {selectedUser.name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Email Address *</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Phone Number</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Assigned Role</label>
                    <select
                      className="form-select"
                      value={formData.roleId}
                      onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                    >
                      {roles.map(r => (
                        <option key={r._id} value={r._id}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button type="button" className="btn btn-light" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button
                    type="submit"
                    className="btn"
                    disabled={actionLoading}
                    style={{ backgroundColor: '#650D23', color: '#FFFFFF', fontWeight: '600' }}
                  >
                    {actionLoading ? 'Saving...' : 'Update Member'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetModal && selectedUser && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Reset Password: {selectedUser.name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowResetModal(false)}></button>
              </div>
              <form onSubmit={handleResetPassword}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-3">
                    Setting a new password will automatically revoke any active logins across all devices for this user.
                  </p>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">New Password * (Min 8 chars)</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new secure password"
                    />
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="resetForceChange"
                      checked={forceChangeOnReset}
                      onChange={(e) => setForceChangeOnReset(e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="resetForceChange">
                      Require user to change password immediately upon next login
                    </label>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button type="button" className="btn btn-light" onClick={() => setShowResetModal(false)}>Cancel</button>
                  <button
                    type="submit"
                    className="btn"
                    disabled={actionLoading}
                    style={{ backgroundColor: '#650D23', color: '#FFFFFF', fontWeight: '600' }}
                  >
                    {actionLoading ? 'Resetting...' : 'Reset Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
