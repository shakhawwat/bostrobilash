import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  PlusCircle,
  Edit,
  Trash2,
  Copy,
  CheckCircle2,
  AlertCircle,
  Lock,
  Users
} from 'lucide-react';
import adminRbacService from '../services/adminRbacService';
import adminAuthService from '../services/adminAuthService';
import PermissionGuard from './components/PermissionGuard';
import { hasPermission } from '../utils/permissionUtils';

const getRoleTheme = (slug = '') => {
  switch (slug) {
    case 'super_admin':
      return { bg: '#F5EBEE', text: '#650D23', color: '#650D23', border: '#FECDD3' };
    case 'manager':
      return { bg: '#EEF0FF', text: '#4338CA', color: '#4338CA', border: '#C7D2FE' };
    case 'accountant':
      return { bg: '#EAF8EE', text: '#15803D', color: '#15803D', border: '#BBF7D0' };
    case 'sales_executive':
      return { bg: '#EAF1FF', text: '#2563EB', color: '#2563EB', border: '#BFDBFE' };
    case 'inventory_manager':
      return { bg: '#FFF3E5', text: '#C2410C', color: '#C2410C', border: '#FED7AA' };
    case 'customer_support':
      return { bg: '#E7F8F5', text: '#0F766E', color: '#0F766E', border: '#99F6E4' };
    case 'marketing_executive':
      return { bg: '#FCEAF4', text: '#BE185D', color: '#BE185D', border: '#FBCFE8' };
    default:
      return { bg: '#F3ECFF', text: '#7C3AED', color: '#7C3AED', border: '#DDD6FE' };
  }
};

export default function AdminRoles() {
  const { admin } = useOutletContext();
  const [roles, setRoles] = useState([]);
  const [registry, setRegistry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: []
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [rolesRes, regRes] = await Promise.all([
        adminRbacService.getRoles(),
        adminRbacService.getPermissions()
      ]);

      if (rolesRes.success) setRoles(rolesRes.roles || []);
      if (regRes.success) setRegistry(regRes);
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to load roles and permissions' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreate = () => {
    setIsEditing(false);
    setSelectedRole(null);
    setFormData({
      name: '',
      description: '',
      permissions: ['dashboard.view']
    });
    setShowModal(true);
  };

  const openEdit = (role) => {
    setIsEditing(true);
    setSelectedRole(role);
    setFormData({
      name: role.name || '',
      description: role.description || '',
      permissions: Array.isArray(role.permissions) ? [...role.permissions] : []
    });
    setShowModal(true);
  };

  const togglePermission = (permId) => {
    setFormData(prev => {
      const exists = prev.permissions.includes(permId);
      const updated = exists
        ? prev.permissions.filter(p => p !== permId)
        : [...prev.permissions, permId];
      return { ...prev, permissions: updated };
    });
  };

  const toggleModuleAll = (moduleId) => {
    if (!registry) return;
    const modulePerms = registry.crudActions.map(act => `${moduleId}.${act}`);
    const allSelected = modulePerms.every(p => formData.permissions.includes(p));

    setFormData(prev => {
      let updated;
      if (allSelected) {
        updated = prev.permissions.filter(p => !modulePerms.includes(p));
      } else {
        const set = new Set([...prev.permissions, ...modulePerms]);
        updated = Array.from(set);
      }
      return { ...prev, permissions: updated };
    });
  };

  const handleSelectAll = () => {
    if (!registry) return;
    const all = [];
    registry.modules.forEach(m => {
      registry.crudActions.forEach(act => all.push(`${m.id}.${act}`));
    });
    registry.advancedPermissions.forEach(adv => all.push(adv.id));
    setFormData(prev => ({ ...prev, permissions: Array.from(new Set(all)) }));
  };

  const handleClearAll = () => {
    setFormData(prev => ({ ...prev, permissions: [] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const csrf = await adminAuthService.getCsrfToken();

      if (isEditing) {
        const res = await adminRbacService.updateRole(
          selectedRole._id,
          {
            name: formData.name,
            description: formData.description,
            permissions: formData.permissions
          },
          csrf.csrfToken
        );
        if (res.success) {
          setAlert({ type: 'success', message: `Role '${formData.name}' updated successfully.` });
          setShowModal(false);
          fetchData();
        }
      } else {
        const res = await adminRbacService.createRole(formData, csrf.csrfToken);
        if (res.success) {
          setAlert({ type: 'success', message: `Role '${formData.name}' created successfully.` });
          setShowModal(false);
          fetchData();
        }
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to save role' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (role) => {
    if (!window.confirm(`Are you sure you want to delete role "${role.name}"?`)) return;

    try {
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.deleteRole(role._id, csrf.csrfToken);
      if (res.success) {
        setAlert({ type: 'success', message: `Role '${role.name}' deleted successfully.` });
        fetchData();
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to delete role' });
    }
  };

  const handleDuplicate = async (role) => {
    try {
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminRbacService.duplicateRole(role._id, csrf.csrfToken);
      if (res.success) {
        setAlert({ type: 'success', message: `Role '${role.name}' duplicated successfully as '${res.role.name}'.` });
        fetchData();
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.response?.data?.message || 'Failed to duplicate role' });
    }
  };

  return (
    <div className="bb-admin-page p-3 p-md-4">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1" style={{ color: '#1F2937' }}>Roles & Permissions</h2>
          <p className="text-muted mb-0" style={{ fontSize: '15px' }}>
            Configure access privileges and security levels across all 32 store modules.
          </p>
        </div>

        <PermissionGuard admin={admin} permission="roles.create">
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
            onClick={openCreate}
          >
            <PlusCircle size={18} />
            <span>Create Custom Role</span>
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

      {/* Roles List Cards */}
      <div className="row g-3">
        {loading ? (
          <div className="col-12 text-center py-5 text-muted">
            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
            Loading role configurations...
          </div>
        ) : (
          roles.map((role) => {
            const isWildcard = role.permissions.includes('*');
            const permCount = isWildcard ? 'Full Access (*)' : `${role.permissions.length} Permissions`;

            return (
              <div key={role._id} className="col-12 col-lg-6">
                <div className="card shadow-sm border-0 h-100" style={{ borderRadius: '12px', backgroundColor: '#FFFFFF' }}>
                  <div className="card-body p-4 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center"
                          style={{
                            width: '42px',
                            height: '42px',
                            backgroundColor: getRoleTheme(role.slug).bg,
                            color: getRoleTheme(role.slug).text,
                            border: `1px solid ${getRoleTheme(role.slug).border}`
                          }}
                        >
                          {role.isProtected ? <Lock size={20} /> : <ShieldCheck size={20} />}
                        </div>
                        <div>
                          <h5 className="fw-bold mb-0" style={{ color: '#1F2937' }}>
                            {role.name}
                          </h5>
                          <span
                            className="badge mt-1"
                            style={{
                              backgroundColor: getRoleTheme(role.slug).bg,
                              color: getRoleTheme(role.slug).text,
                              border: `1px solid ${getRoleTheme(role.slug).border}`,
                              fontSize: '11px',
                              fontWeight: '600'
                            }}
                          >
                            {role.slug}
                          </span>
                        </div>
                      </div>

                      <div className="d-flex gap-1">
                        <PermissionGuard admin={admin} permission="roles.create">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Duplicate Role"
                            onClick={() => handleDuplicate(role)}
                          >
                            <Copy size={15} />
                          </button>
                        </PermissionGuard>
                        <PermissionGuard admin={admin} permission="roles.edit">
                          {!(role.isProtected && role.slug === 'super_admin') && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              title="Edit Permissions"
                              onClick={() => openEdit(role)}
                            >
                              <Edit size={15} />
                            </button>
                          )}
                        </PermissionGuard>
                        <PermissionGuard admin={admin} permission="roles.delete">
                          {!role.isProtected && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              title="Delete Role"
                              onClick={() => handleDelete(role)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </PermissionGuard>
                      </div>
                    </div>

                    <p className="text-muted small mb-3 flex-grow-1" style={{ lineHeight: '1.5' }}>
                      {role.description || 'No description provided.'}
                    </p>

                    <div className="pt-3 border-top d-flex justify-content-between align-items-center">
                      <div className="d-flex align-items-center gap-2 text-muted small">
                        <Users size={16} />
                        <span><strong>{role.membersCount}</strong> assigned member{role.membersCount !== 1 ? 's' : ''}</span>
                      </div>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: isWildcard ? '#FEE2E2' : '#EEF2FF',
                          color: isWildcard ? '#991B1B' : '#3730A3',
                          fontSize: '12px',
                          padding: '6px 12px',
                          borderRadius: '6px'
                        }}
                      >
                        {permCount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Role Editor Modal */}
      {showModal && registry && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">
                  {isEditing ? `Edit Role: ${selectedRole.name}` : 'Create Custom Role'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {/* Basic Info */}
                  <div className="row g-3 mb-4">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold">Role Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Warehouse Associate"
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold">Description</label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Brief summary of duties and permissions"
                      />
                    </div>
                  </div>

                  {/* Actions Header */}
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold text-uppercase mb-0" style={{ color: '#4B5563', fontSize: '13px', letterSpacing: '0.05em' }}>
                      Module Permission Matrix (CRUD)
                    </h6>
                    <div className="d-flex gap-2 align-items-center">
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={handleSelectAll}>
                        Select All
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={handleClearAll}>
                        Clear All
                      </button>
                      <span className="small text-muted ms-2">
                        Selected: <strong>{formData.permissions.length}</strong> permissions
                      </span>
                    </div>
                  </div>

                  {/* Permission Matrix */}
                  <div className="mb-4">
                    <div className="table-responsive border rounded" style={{ maxHeight: '380px' }}>
                      <table className="table table-hover align-middle mb-0">
                        <thead style={{ backgroundColor: '#FAF8F5', position: 'sticky', top: 0, zIndex: 1 }}>
                          <tr>
                            <th className="px-3 py-2" style={{ width: '35%' }}>MODULE</th>
                            <th className="text-center py-2">ALL</th>
                            <th className="text-center py-2">VIEW</th>
                            <th className="text-center py-2">CREATE</th>
                            <th className="text-center py-2">EDIT</th>
                            <th className="text-center py-2">DELETE</th>
                          </tr>
                        </thead>
                        <tbody>
                          {registry.modules.map(mod => {
                            const modPerms = registry.crudActions.map(act => `${mod.id}.${act}`);
                            const allChecked = modPerms.every(p => formData.permissions.includes(p));

                            return (
                              <tr key={mod.id}>
                                <td className="px-3 py-2 fw-semibold text-secondary">
                                  {mod.name}
                                </td>
                                <td className="text-center py-2">
                                  <input
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={allChecked}
                                    onChange={() => toggleModuleAll(mod.id)}
                                    title="Toggle all for this module"
                                  />
                                </td>
                                {registry.crudActions.map(act => {
                                  const permKey = `${mod.id}.${act}`;
                                  const isChecked = formData.permissions.includes(permKey);
                                  return (
                                    <td key={act} className="text-center py-2">
                                      <input
                                        type="checkbox"
                                        className="form-check-input"
                                        checked={isChecked}
                                        onChange={() => togglePermission(permKey)}
                                      />
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Advanced Business Permissions */}
                  <div>
                    <h6 className="fw-bold text-uppercase mb-2" style={{ color: '#4B5563', fontSize: '13px', letterSpacing: '0.05em' }}>
                      Special Business & Operational Permissions
                    </h6>
                    <div className="row g-2">
                      {registry.advancedPermissions.map(adv => {
                        const isChecked = formData.permissions.includes(adv.id);
                        return (
                          <div key={adv.id} className="col-12 col-md-6">
                            <div
                              className="p-3 border rounded d-flex align-items-start gap-2 h-100"
                              style={{ backgroundColor: isChecked ? '#FFF2D2' : '#FFFFFF', cursor: 'pointer' }}
                              onClick={() => togglePermission(adv.id)}
                            >
                              <input
                                type="checkbox"
                                className="form-check-input mt-1"
                                checked={isChecked}
                                onChange={() => {}} // handled by parent onClick
                              />
                              <div>
                                <div className="fw-semibold small" style={{ color: '#1F2937' }}>
                                  {adv.name}
                                </div>
                                <div className="text-muted" style={{ fontSize: '12px' }}>
                                  <code>{adv.id}</code>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button type="button" className="btn btn-light" onClick={() => setShowModal(false)}>Cancel</button>
                  <button
                    type="submit"
                    className="btn"
                    disabled={actionLoading}
                    style={{ backgroundColor: '#650D23', color: '#FFFFFF', fontWeight: '600' }}
                  >
                    {actionLoading ? 'Saving...' : isEditing ? 'Update Role' : 'Create Role'}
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
