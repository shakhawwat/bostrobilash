import React, { useState, useEffect } from 'react';
import { Truck, Plus, Edit2, Trash2, Check, X, AlertCircle } from 'lucide-react';
import adminDeliveryService from '../services/adminDeliveryService';

export default function AdminDelivery() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modal / Form state
  const [showModal, setShowModal] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    deliveryCharge: 0,
    estimatedDelivery: '',
    coveredAreas: '',
    isActive: true
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchZones = async () => {
    setLoading(true);
    try {
      const res = await adminDeliveryService.getDeliveryZones();
      if (res?.success) {
        setZones(res.data);
      }
    } catch (err) {
      console.error('Fetch delivery zones error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
  }, []);

  const handleOpenAdd = () => {
    setEditingZone(null);
    setFormData({
      name: '',
      code: '',
      deliveryCharge: 0,
      estimatedDelivery: '2-3 Days',
      coveredAreas: '',
      isActive: true
    });
    setShowModal(true);
  };

  const handleOpenEdit = (zone) => {
    setEditingZone(zone);
    setFormData({
      name: zone.name,
      code: zone.code,
      deliveryCharge: (zone.deliveryCharge || 0) / 100,
      estimatedDelivery: zone.estimatedDelivery || '',
      coveredAreas: zone.coveredAreas || '',
      isActive: zone.isActive !== false
    });
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim(),
        deliveryCharge: Math.round(Number(formData.deliveryCharge) * 100),
        estimatedDelivery: formData.estimatedDelivery.trim(),
        coveredAreas: formData.coveredAreas.trim(),
        isActive: formData.isActive
      };

      if (editingZone) {
        const res = await adminDeliveryService.updateDeliveryZone(editingZone._id, payload);
        if (res?.success) {
          setSuccessMessage('Delivery zone updated successfully.');
          setShowModal(false);
          fetchZones();
        }
      } else {
        const res = await adminDeliveryService.createDeliveryZone(payload);
        if (res?.success) {
          setSuccessMessage('Delivery zone created successfully.');
          setShowModal(false);
          fetchZones();
        }
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to save delivery zone.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete zone "${name}"?`)) {
      return;
    }

    try {
      const res = await adminDeliveryService.deleteDeliveryZone(id);
      if (res?.success) {
        setSuccessMessage('Zone deleted successfully.');
        fetchZones();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete zone.');
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Delivery Zones & Shipping Rates
          </h1>
          <p className="text-secondary small mb-0">
            Total Zones: <strong className="text-dark">{zones.length}</strong> geographical delivery zones configured
          </p>
        </div>
        <button
          type="button"
          className="bb-btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenAdd}
          style={{ height: '44px' }}
        >
          <Plus size={18} /> Add New Zone
        </button>
      </div>

      {successMessage && (
        <div className="alert alert-success py-2 mb-3 small d-flex align-items-center justify-content-between">
          <span>{successMessage}</span>
          <button className="btn-close" onClick={() => setSuccessMessage('')}></button>
        </div>
      )}

      {/* Table */}
      <div className="bb-admin-card overflow-hidden">
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Zone Name</th>
                <th>Code</th>
                <th className="text-end">Shipping Fee (BDT)</th>
                <th>Estimated Time</th>
                <th>Covered Districts / Areas</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading delivery zones...
                  </td>
                </tr>
              ) : zones.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-secondary">
                    <Truck size={40} className="mb-2 text-muted d-block mx-auto" />
                    No delivery zones configured yet.
                  </td>
                </tr>
              ) : (
                zones.map((zone) => (
                  <tr key={zone._id}>
                    <td className="fw-semibold text-dark">{zone.name}</td>
                    <td className="font-monospace small text-secondary">{zone.code}</td>
                    <td className="text-end fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                      ৳{((zone.deliveryCharge || 0) / 100).toFixed(2)}
                    </td>
                    <td className="small text-secondary">{zone.estimatedDelivery || '—'}</td>
                    <td className="small text-secondary">{zone.coveredAreas || 'All areas'}</td>
                    <td className="text-center">
                      <span className={`bb-status-badge ${zone.isActive ? 'status-active' : 'status-inactive'}`}>
                        {zone.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary p-1 px-2"
                          onClick={() => handleOpenEdit(zone)}
                          title="Edit Zone"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger p-1 px-2"
                          onClick={() => handleDelete(zone._id, zone.name)}
                          title="Delete Zone"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  {editingZone ? 'Edit Delivery Zone' : 'Add New Delivery Zone'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleFormSubmit}>
                <div className="modal-body p-4">
                  {errorMessage && (
                    <div className="alert alert-danger py-2 small mb-3">
                      {errorMessage}
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">
                      Zone Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Inside Dhaka / Outside Dhaka"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">
                      Zone Code (Unique) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control text-uppercase font-monospace"
                      placeholder="INSIDE_DHAKA"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">
                      Delivery Charge (BDT) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      className="form-control"
                      placeholder="80"
                      value={formData.deliveryCharge}
                      onChange={(e) => setFormData({ ...formData, deliveryCharge: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Estimated Delivery Time</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 2-3 Days"
                      value={formData.estimatedDelivery}
                      onChange={(e) => setFormData({ ...formData, estimatedDelivery: e.target.value })}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Covered Districts / Areas</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Dhaka Metropolitan Area"
                      value={formData.coveredAreas}
                      onChange={(e) => setFormData({ ...formData, coveredAreas: e.target.value })}
                    />
                  </div>

                  <div className="form-check form-switch mt-3">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="isActiveSwitch"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    <label className="form-check-label small fw-bold text-secondary" htmlFor="isActiveSwitch">
                      Active Zone
                    </label>
                  </div>
                </div>

                <div className="modal-footer border-top bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save Zone'}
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
