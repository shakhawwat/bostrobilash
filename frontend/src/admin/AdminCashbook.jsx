import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { RefreshCw, Download, Calendar, DollarSign } from 'lucide-react';

export default function AdminCashbook() {
  const [cashbook, setCashbook] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminAccountingService.getCashbook();
      if (res.success) {
        setCashbook(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatBDT = (poisha) => '৳' + (Math.round(poisha || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Cashbook & Running Ledger
          </h1>
          <p className="text-secondary small mb-0">
            Chronological journal entries of all debits, credits, and running balances
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={loadData}
            style={{ height: '44px' }}
          >
            <RefreshCw size={18} /> Refresh
          </button>
        </div>
      </div>

      <div className="bb-admin-card overflow-hidden">
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light">
          <h2 className="h6 fw-bold mb-0 text-dark">
            Journal Entries ({cashbook?.entries?.length || 0})
          </h2>
          <div className="text-dark small">
            Closing Balance: <span className="text-success fw-bold fs-6">{formatBDT(cashbook?.closingBalance)}</span>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Entry #</th>
                <th>Description & Account</th>
                <th className="text-end text-success">Debit / Inflow (+)</th>
                <th className="text-end text-danger">Credit / Outflow (-)</th>
                <th className="text-end">Running Balance</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading cashbook...
                  </td>
                </tr>
              ) : (!cashbook?.entries || cashbook.entries.length === 0) ? (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-5">
                    No ledger entries recorded.
                  </td>
                </tr>
              ) : (
                cashbook.entries.map((entry, idx) => (
                  <tr key={idx}>
                    <td className="text-secondary small">
                      {new Date(entry.date).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                    </td>
                    <td className="fw-semibold text-dark">{entry.entryNumber}</td>
                    <td>
                      <div className="text-dark fw-medium">{entry.description}</div>
                      <div className="text-secondary small">{entry.accountName}</div>
                    </td>
                    <td className="text-end text-success fw-medium">
                      {entry.debit > 0 ? formatBDT(entry.debit) : '—'}
                    </td>
                    <td className="text-end text-danger fw-medium">
                      {entry.credit > 0 ? formatBDT(entry.credit) : '—'}
                    </td>
                    <td className="text-end fw-bold" style={{ color: 'var(--admin-teal, #0F766E)' }}>
                      {formatBDT(entry.balance)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
