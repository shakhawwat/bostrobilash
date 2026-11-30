import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { Plus, Trash2, RefreshCw, Tag } from 'lucide-react';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form states
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState('fixed');
  const [discountValue, setDiscountValue] = useState('');
  const [minOrder, setMinOrder] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminAccountingService.getCoupons();
      if (res.success) setCoupons(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!code || !discountValue) return;
    try {
      await adminAccountingService.createCoupon({
        code,
        discountType,
        discountValue: discountType === 'fixed' ? Math.round(Number(discountValue) * 100) : Number(discountValue),
        minimumOrderAmount: minOrder ? Math.round(Number(minOrder) * 100) : 0
      });
      setModalOpen(false);
      setCode('');
      setDiscountValue('');
      setMinOrder('');
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this coupon?')) return;
    try {
      await adminAccountingService.deleteCoupon(id);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const formatBDT = (poisha) => '৳' + (Math.round(poisha || 0) / 100).toLocaleString('en-US');

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Discount Coupons & Promo Codes
          </h1>
          <p className="text-secondary small mb-0">
            Create and manage promotional discount vouchers for checkout
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => setModalOpen(true)}
            style={{ height: '44px' }}
          >
            <Plus size={18} /> New Coupon
          </button>
        </div>
      </div>

      <div className="bb-admin-card overflow-hidden">
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
          <h2 className="h6 fw-bold mb-0 text-dark">Active Coupons ({coupons.length})</h2>
          <button className="btn btn-outline-secondary btn-sm p-1" onClick={loadData} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Coupon Code</th>
                <th>Discount Type</th>
                <th className="text-center">Discount Value</th>
                <th className="text-end">Min. Order Amount</th>
                <th className="text-center">Status</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading coupons...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-5">
                    No promotional coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <span className="fw-bold font-monospace text-uppercase" style={{ color: 'var(--admin-primary, #650D23)' }}>
                        {c.code}
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        {c.discountType === 'percentage' ? 'Percentage (%)' : 'Fixed Amount (BDT)'}
                      </span>
                    </td>
                    <td className="text-center fw-bold text-success">
                      {c.discountType === 'percentage' ? `${c.discountValue}%` : formatBDT(c.discountValue)}
                    </td>
                    <td className="text-end text-dark">
                      {c.minimumOrderAmount > 0 ? formatBDT(c.minimumOrderAmount) : 'No Minimum'}
                    </td>
                    <td className="text-center">
                      <span className={`bb-status-badge ${c.isActive ? 'status-active' : 'status-inactive'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-center">
                      <button
                        className="btn btn-sm btn-outline-danger p-1 px-2"
                        onClick={() => handleDelete(c._id)}
                        title="Delete coupon"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Coupon Modal */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Create Discount Coupon
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)}></button>
              </div>
              <form onSubmit={handleCreateCoupon}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Coupon Code *</label>
                    <input
                      type="text"
                      className="form-control text-uppercase font-monospace"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="e.g. EID2026"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Discount Type</label>
                    <select
                      className="form-select"
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value)}
                    >
                      <option value="fixed">Fixed Amount (BDT)</option>
                      <option value="percentage">Percentage (%)</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">
                      Discount Value ({discountType === 'percentage' ? '%' : 'BDT'}) *
                    </label>
                    <input
                      type="number"
                      step="1"
                      className="form-control"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={discountType === 'percentage' ? '10' : '200'}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Minimum Order Amount (BDT)</label>
                    <input
                      type="number"
                      step="1"
                      className="form-control"
                      value={minOrder}
                      onChange={(e) => setMinOrder(e.target.value)}
                      placeholder="0 for any amount"
                    />
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4">
                    Create Coupon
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
