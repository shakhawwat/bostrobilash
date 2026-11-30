import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { Plus, RefreshCw, CheckCircle, AlertCircle, DollarSign, Truck } from 'lucide-react';

export default function AdminCODSettlements() {
  const [settlements, setSettlements] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form states
  const [courierName, setCourierName] = useState('Steadfast');
  const [collectedAmount, setCollectedAmount] = useState('');
  const [courierCharge, setCourierCharge] = useState('');
  const [codFee, setCodFee] = useState('');
  const [returnCharge, setReturnCharge] = useState('');
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [orderNumbersText, setOrderNumbersText] = useState('');
  const [referenceCode, setReferenceCode] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [setRes, accRes] = await Promise.all([
        adminAccountingService.getCODSettlements(),
        adminAccountingService.getFinancialAccounts()
      ]);
      if (setRes.success) setSettlements(setRes.data);
      if (accRes.success) setAccounts(accRes.data.filter(a => a.type !== 'courier_receivable'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSettlement = async (e) => {
    e.preventDefault();
    const collected = Number(collectedAmount);
    if (!collected || collected <= 0 || !destinationAccountId) return;

    try {
      const orderNumbers = orderNumbersText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      await adminAccountingService.createCODSettlement({
        courierName,
        totalCollectedAmount: Math.round(collected * 100),
        courierCharge: Math.round(Number(courierCharge || 0) * 100),
        codFee: Math.round(Number(codFee || 0) * 100),
        returnCharge: Math.round(Number(returnCharge || 0) * 100),
        destinationAccountId,
        orderNumbers,
        referenceCode
      });

      setModalOpen(false);
      setCollectedAmount('');
      setCourierCharge('');
      setCodFee('');
      setReturnCharge('');
      setOrderNumbersText('');
      setReferenceCode('');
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
            Courier COD Reconciliation & Settlements
          </h1>
          <p className="text-secondary small mb-0">
            Reconcile Cash on Delivery payouts received from Steadfast, Pathao, RedX, and Paperfly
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
            onClick={() => setModalOpen(true)}
            style={{ height: '44px' }}
          >
            <Plus size={18} /> Record COD Settlement
          </button>
        </div>
      </div>

      <div className="bb-admin-card overflow-hidden">
        <div className="p-3 border-bottom">
          <h2 className="h6 fw-bold mb-0 text-dark">Settlement Vouchers ({settlements.length})</h2>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Voucher # / Date</th>
                <th>Courier Partner</th>
                <th className="text-end">Collected From Customers</th>
                <th className="text-end">Courier Deductions</th>
                <th className="text-end text-success">Net Bank Deposit</th>
                <th>Reference Code</th>
                <th className="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading settlements...
                  </td>
                </tr>
              ) : settlements.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-5">
                    No COD settlements recorded yet.
                  </td>
                </tr>
              ) : (
                settlements.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div className="fw-bold text-dark">{s.settlementNumber}</div>
                      <div className="text-secondary small">
                        {new Date(s.settlementDate).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                      </div>
                    </td>
                    <td className="fw-semibold text-dark">{s.courierName}</td>
                    <td className="text-end fw-bold text-dark">{formatBDT(s.totalCollectedAmount)}</td>
                    <td className="text-end text-danger">
                      - {formatBDT(s.courierCharge + (s.codFee || 0) + (s.returnCharge || 0))}
                    </td>
                    <td className="text-end text-success fw-bold">{formatBDT(s.netSettledAmount)}</td>
                    <td className="text-secondary small">{s.referenceCode || '—'}</td>
                    <td className="text-center">
                      <span className="bb-status-badge status-paid">Settled</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reconcile Settlement Modal */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Record Courier Settlement
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)}></button>
              </div>
              <form onSubmit={handleCreateSettlement}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Courier Partner *</label>
                    <select className="form-select" value={courierName} onChange={(e) => setCourierName(e.target.value)}>
                      <option value="Steadfast">Steadfast Courier</option>
                      <option value="Pathao">Pathao Courier</option>
                      <option value="Paperfly">Paperfly</option>
                      <option value="RedX">RedX</option>
                      <option value="Sundarban">Sundarban Courier</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Total Customer Collected Cash (BDT) *</label>
                    <input type="number" step="1" className="form-control" value={collectedAmount} onChange={(e) => setCollectedAmount(e.target.value)} placeholder="e.g. 5000" required />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-bold text-secondary">Delivery Charge Deducted (BDT)</label>
                      <input type="number" step="1" className="form-control" value={courierCharge} onChange={(e) => setCourierCharge(e.target.value)} placeholder="e.g. 120" />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-bold text-secondary">COD Fee / Commission (BDT)</label>
                      <input type="number" step="1" className="form-control" value={codFee} onChange={(e) => setCodFee(e.target.value)} placeholder="0" />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Deposit Account (Bank / Cash) *</label>
                    <select className="form-select" value={destinationAccountId} onChange={(e) => setDestinationAccountId(e.target.value)} required>
                      <option value="">Select Account</option>
                      {accounts.map((a) => (
                        <option key={a._id} value={a._id}>{a.name} ({formatBDT(a.balance)})</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Order Numbers (comma separated)</label>
                    <input type="text" className="form-control" value={orderNumbersText} onChange={(e) => setOrderNumbersText(e.target.value)} placeholder="e.g. ORD-1001, ORD-1002" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Transaction / Invoice Reference</label>
                    <input type="text" className="form-control" value={referenceCode} onChange={(e) => setReferenceCode(e.target.value)} placeholder="Payout Reference / UTR Number" />
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="bb-btn-primary px-4">
                    Confirm Settlement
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
