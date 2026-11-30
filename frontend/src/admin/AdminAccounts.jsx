import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  TrendingUp,
  CreditCard,
  Building,
  RefreshCw,
  Plus
} from 'lucide-react';

export default function AdminAccounts() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [transferModal, setTransferModal] = useState(false);
  const [fromAcc, setFromAcc] = useState('');
  const [toAcc, setToAcc] = useState('');
  const [amount, setAmount] = useState('');
  const [transferNotes, setTransferNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminAccountingService.getOverview();
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load accounting overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!fromAcc || !toAcc || !amount || Number(amount) <= 0) return;
    try {
      await adminAccountingService.transferFunds({
        fromAccountId: fromAcc,
        toAccountId: toAcc,
        amount: Math.round(Number(amount) * 100),
        notes: transferNotes
      });
      setTransferModal(false);
      setAmount('');
      setTransferNotes('');
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const formatBDT = (poisha) => {
    return '৳' + (Math.round(poisha || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  if (loading && !data) {
    return (
      <div className="bb-admin-page text-center py-5 text-secondary">
        <div className="spinner-border spinner-border-sm me-2" role="status"></div>
        Loading accounts & financial summary...
      </div>
    );
  }

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Financial Overview & Accounts
          </h1>
          <p className="text-secondary small mb-0">
            Real-time internal accounts, cash & bank balance, receivables and inventory value
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={loadData}
            style={{ height: '44px', fontWeight: 600 }}
          >
            <RefreshCw size={18} /> Refresh
          </button>
          <button
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => setTransferModal(true)}
            style={{ height: '44px' }}
          >
            <ArrowUpRight size={18} /> Transfer Funds
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger mb-4">{error}</div>}

      {/* KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="bb-admin-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-secondary small fw-medium">Cash & Bank Balance</span>
              <div className="rounded-3 p-2 bg-success-subtle text-success">
                <Wallet size={18} />
              </div>
            </div>
            <h3 className="h4 fw-bold mb-1 text-dark">{formatBDT(data?.totalCashAndBank)}</h3>
            <span className="text-secondary small">Petty cash, bank accounts & mobile wallets</span>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="bb-admin-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-secondary small fw-medium">Courier COD Receivable</span>
              <div className="rounded-3 p-2 bg-primary-subtle text-primary">
                <DollarSign size={18} />
              </div>
            </div>
            <h3 className="h4 fw-bold mb-1 text-dark">{formatBDT(data?.totalCourierReceivable)}</h3>
            <span className="text-secondary small">Pending settlement from couriers</span>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="bb-admin-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-secondary small fw-medium">Inventory Valuation (Cost)</span>
              <div className="rounded-3 p-2 bg-warning-subtle text-warning-emphasis">
                <Building size={18} />
              </div>
            </div>
            <h3 className="h4 fw-bold mb-1 text-dark">{formatBDT(data?.totalInventoryValue)}</h3>
            <span className="text-secondary small">{data?.totalStockUnits || 0} physical units in stock</span>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="bb-admin-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-secondary small fw-medium">Total Business Assets</span>
              <div className="rounded-3 p-2 bg-info-subtle text-info">
                <TrendingUp size={18} />
              </div>
            </div>
            <h3 className="h4 fw-bold mb-1" style={{ color: 'var(--admin-primary, #650D23)' }}>
              {formatBDT(data?.totalAssets)}
            </h3>
            <span className="text-secondary small">Cash + Bank + Receivables + Stock</span>
          </div>
        </div>
      </div>

      {/* P&L Snapshot */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-8">
          <div className="bb-admin-card p-4">
            <h2 className="h5 fw-bold mb-3 pb-2 border-bottom text-dark">Profit & Loss Summary</h2>
            <div className="table-responsive">
              <table className="table align-middle bb-admin-table mb-0">
                <tbody>
                  <tr>
                    <td className="text-secondary">Gross Sales</td>
                    <td className="text-end fw-semibold text-dark">{formatBDT(data?.grossSales)}</td>
                  </tr>
                  <tr>
                    <td className="text-secondary">Discounts Given to Customers</td>
                    <td className="text-end text-danger">- {formatBDT(data?.totalDiscounts)}</td>
                  </tr>
                  <tr>
                    <td className="text-secondary">Delivery Fees Collected</td>
                    <td className="text-end fw-semibold text-dark">{formatBDT(data?.totalDeliveryFeeCollected)}</td>
                  </tr>
                  <tr className="table-light">
                    <td className="fw-bold text-dark">Customer Payable Total</td>
                    <td className="text-end fw-bold text-dark">{formatBDT(data?.totalCustomerPayable)}</td>
                  </tr>
                  <tr>
                    <td className="text-secondary">Cost of Goods Sold (COGS)</td>
                    <td className="text-end text-danger">- {formatBDT(data?.totalCOGS)}</td>
                  </tr>
                  <tr className="table-light">
                    <td className="fw-bold text-dark">Gross Profit</td>
                    <td className="text-end text-success fw-bold">{formatBDT(data?.grossProfit)}</td>
                  </tr>
                  <tr>
                    <td className="text-secondary">Operating Expenses (Admin & Marketing)</td>
                    <td className="text-end text-danger">- {formatBDT(data?.totalExpenses)}</td>
                  </tr>
                  <tr className="table-light border-top">
                    <td className="fw-bold fs-6" style={{ color: 'var(--admin-primary, #650D23)' }}>Net Profit</td>
                    <td className={`text-end fw-bold fs-5 ${(data?.netProfit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                      {formatBDT(data?.netProfit)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Financial Accounts list */}
        <div className="col-12 col-lg-4">
          <div className="bb-admin-card p-4 h-100">
            <h2 className="h5 fw-bold mb-3 pb-2 border-bottom text-dark">Internal Accounts</h2>
            <div className="list-group list-group-flush">
              {data?.accounts?.map((acc) => (
                <div key={acc._id} className="list-group-item bg-transparent px-0 py-3 border-light d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-semibold text-dark">{acc.name}</div>
                    <div className="text-secondary small">
                      {acc.type.toUpperCase()} {acc.accountNumber ? `• ${acc.accountNumber}` : ''}
                    </div>
                  </div>
                  <div className="fw-bold text-end text-dark">
                    {formatBDT(acc.balance)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Transfer Funds Modal */}
      {transferModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Internal Fund Transfer
                </h5>
                <button type="button" className="btn-close" onClick={() => setTransferModal(false)}></button>
              </div>
              <form onSubmit={handleTransfer}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">From Account *</label>
                    <select className="form-select" value={fromAcc} onChange={(e) => setFromAcc(e.target.value)} required>
                      <option value="">Select source account</option>
                      {data?.accounts?.map((a) => (
                        <option key={a._id} value={a._id}>{a.name} ({formatBDT(a.balance)})</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">To Account *</label>
                    <select className="form-select" value={toAcc} onChange={(e) => setToAcc(e.target.value)} required>
                      <option value="">Select destination account</option>
                      {data?.accounts?.map((a) => (
                        <option key={a._id} value={a._id}>{a.name} ({formatBDT(a.balance)})</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Transfer Amount (BDT) *</label>
                    <input type="number" step="1" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 5000" required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Notes / Remarks</label>
                    <input type="text" className="form-control" value={transferNotes} onChange={(e) => setTransferNotes(e.target.value)} placeholder="Reason for transfer" />
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setTransferModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4">
                    Confirm Transfer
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
