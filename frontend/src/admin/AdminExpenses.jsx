import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { Plus, RefreshCw, Filter, Receipt } from 'lucide-react';

export default function AdminExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);

  // Form states
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [payee, setPayee] = useState('');
  const [notes, setNotes] = useState('');

  // Category form state
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState('operating');

  const loadData = async () => {
    setLoading(true);
    try {
      const [expRes, catRes, accRes] = await Promise.all([
        adminAccountingService.getExpenses(),
        adminAccountingService.getExpenseCategories(),
        adminAccountingService.getFinancialAccounts()
      ]);
      if (expRes.success) setExpenses(expRes.data);
      if (catRes.success) setCategories(catRes.data);
      if (accRes.success) setAccounts(accRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    if (!categoryId || !amount || !accountId) return;
    try {
      await adminAccountingService.createExpense({
        categoryId,
        amount: Math.round(Number(amount) * 100),
        paymentAccountId: accountId,
        payee,
        notes
      });
      setModalOpen(false);
      setAmount('');
      setPayee('');
      setNotes('');
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName) return;
    try {
      await adminAccountingService.createExpenseCategory({
        name: newCatName,
        type: newCatType
      });
      setCatModalOpen(false);
      setNewCatName('');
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
            Operating Expenses & Overhead
          </h1>
          <p className="text-secondary small mb-0">
            Record advertising, packaging, courier fees, rent, payroll, and maintenance costs
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={() => setCatModalOpen(true)}
            style={{ height: '44px', fontWeight: 600 }}
          >
            <Plus size={18} /> New Category
          </button>
          <button
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => setModalOpen(true)}
            style={{ height: '44px' }}
          >
            <Plus size={18} /> Record Expense
          </button>
        </div>
      </div>

      <div className="bb-admin-card overflow-hidden">
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
          <h2 className="h6 fw-bold mb-0 text-dark">Expense Records ({expenses.length})</h2>
          <button className="btn btn-outline-secondary btn-sm p-1" onClick={loadData} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Voucher # / Date</th>
                <th>Category</th>
                <th>Payee / Recipient</th>
                <th>Payment Account</th>
                <th>Remarks / Description</th>
                <th className="text-end">Amount (BDT)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading expenses...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-5">
                    No expense vouchers recorded.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp._id}>
                    <td>
                      <div className="fw-bold text-dark">{exp.expenseNumber}</div>
                      <div className="text-secondary small">
                        {new Date(exp.date).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                      </div>
                    </td>
                    <td><span className="badge bg-light text-dark border">{exp.categoryName}</span></td>
                    <td className="text-dark fw-medium">{exp.payee || '—'}</td>
                    <td className="text-secondary small">{exp.paymentAccountName}</td>
                    <td className="text-secondary small">{exp.notes || '—'}</td>
                    <td className="text-end fw-bold text-danger">{formatBDT(exp.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Record New Expense
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)}></button>
              </div>
              <form onSubmit={handleCreateExpense}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Expense Category *</label>
                    <select className="form-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Amount (BDT) *</label>
                    <input type="number" step="1" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 1500" required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Payment Account *</label>
                    <select className="form-select" value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
                      <option value="">Select Account</option>
                      {accounts.map((a) => (
                        <option key={a._id} value={a._id}>{a.name} ({formatBDT(a.balance)})</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Payee / Recipient</label>
                    <input type="text" className="form-control" value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="e.g. Paperfly / Facebook Ad Spend / Supplier" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Remarks / Description</label>
                    <input type="text" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Details or reference" />
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4">
                    Save Expense
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {catModalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Create Expense Category
                </h5>
                <button type="button" className="btn-close" onClick={() => setCatModalOpen(false)}></button>
              </div>
              <form onSubmit={handleCreateCategory}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Category Name *</label>
                    <input type="text" className="form-control" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="e.g. Photoshoot & Modeling" required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Expense Classification</label>
                    <select className="form-select" value={newCatType} onChange={(e) => setNewCatType(e.target.value)}>
                      <option value="operating">Operating Expenses</option>
                      <option value="marketing">Advertising & Marketing</option>
                      <option value="courier">Courier Shipping Costs</option>
                      <option value="packaging">Packaging Materials</option>
                      <option value="salary">Staff Salary & Honors</option>
                      <option value="rent">Rent & Utilities</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setCatModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4">
                    Create Category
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
