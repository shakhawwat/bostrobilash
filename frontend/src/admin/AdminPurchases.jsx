import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { Plus, RefreshCw, ShoppingBag, Truck, UserCheck } from 'lucide-react';

export default function AdminPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supplierModal, setSupplierModal] = useState(false);

  // Supplier form
  const [supName, setSupName] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supPhone, setSupPhone] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [purRes, supRes] = await Promise.all([
        adminAccountingService.getPurchases(),
        adminAccountingService.getSuppliers()
      ]);
      if (purRes.success) setPurchases(purRes.data);
      if (supRes.success) setSuppliers(supRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    if (!supName || !supPhone) return;
    try {
      await adminAccountingService.createSupplier({
        name: supName,
        company: supCompany,
        phone: supPhone
      });
      setSupplierModal(false);
      setSupName('');
      setSupCompany('');
      setSupPhone('');
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const formatBDT = (poisha) => '৳' + (Math.round(poisha || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Purchases & Supplier Management
          </h1>
          <p className="text-secondary small mb-0">
            Track purchase orders, supplier ledgers, and inventory acquisition costs
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => setSupplierModal(true)}
            style={{ height: '44px' }}
          >
            <UserCheck size={18} />
            <span>Add Supplier</span>
          </button>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Suppliers List */}
        <div className="col-12 col-lg-4">
          <div className="bb-admin-card h-100">
            <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
              <h2 className="h6 fw-bold mb-0 text-dark">Suppliers ({suppliers.length})</h2>
              <button className="btn btn-outline-secondary btn-sm p-1" onClick={loadData} title="Refresh">
                <RefreshCw size={14} />
              </button>
            </div>
            <div className="list-group list-group-flush">
              {suppliers.length === 0 ? (
                <div className="p-4 text-secondary text-center small">No suppliers registered.</div>
              ) : (
                suppliers.map((s) => (
                  <div key={s._id} className="list-group-item bg-transparent border-light py-3">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <div className="fw-bold text-dark">{s.name}</div>
                        <div className="text-secondary small">{s.company || 'Artisan / Weaver'} • {s.phone}</div>
                      </div>
                      <div className="text-end">
                        <div className="small text-secondary">Payable Due</div>
                        <div className="text-danger fw-bold">{formatBDT(s.balanceDue)}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Purchase Orders List */}
        <div className="col-12 col-lg-8">
          <div className="bb-admin-card h-100 overflow-hidden">
            <div className="p-3 border-bottom">
              <h2 className="h6 fw-bold mb-0 text-dark">Purchase Invoices ({purchases.length})</h2>
            </div>
            <div className="table-responsive">
              <table className="table align-middle bb-admin-table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Invoice # / Date</th>
                    <th>Supplier</th>
                    <th className="text-center">Items</th>
                    <th className="text-end">Total Amount</th>
                    <th className="text-end">Paid</th>
                    <th className="text-end">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-secondary py-5">
                        No purchase invoices recorded yet.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <div className="fw-bold text-dark">{p.purchaseNumber}</div>
                          <div className="text-secondary small">
                            {new Date(p.purchaseDate).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                          </div>
                        </td>
                        <td className="fw-medium text-dark">{p.supplierName}</td>
                        <td className="text-center text-secondary">
                          {p.items?.reduce((acc, i) => acc + (i.quantity || 0), 0) || 0} units
                        </td>
                        <td className="text-end fw-bold text-dark">{formatBDT(p.totalAmount)}</td>
                        <td className="text-end text-success fw-medium">{formatBDT(p.paidAmount)}</td>
                        <td className="text-end text-danger fw-medium">{formatBDT(p.dueAmount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add Supplier Modal */}
      {supplierModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Add New Supplier
                </h5>
                <button type="button" className="btn-close" onClick={() => setSupplierModal(false)} aria-label="Close" />
              </div>
              <form onSubmit={handleCreateSupplier}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Supplier / Artisan Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supName}
                      onChange={(e) => setSupName(e.target.value)}
                      placeholder="e.g. Jamal Uddin"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Company / Weavers Union</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supCompany}
                      onChange={(e) => setSupCompany(e.target.value)}
                      placeholder="e.g. Rupganj Jamdani Weavers"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Phone Number *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supPhone}
                      onChange={(e) => setSupPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setSupplierModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4">
                    Save Supplier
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
