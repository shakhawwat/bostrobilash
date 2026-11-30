import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { RefreshCw, BarChart2, TrendingUp, DollarSign, Package } from 'lucide-react';

export default function AdminFinancialReports() {
  const [pnl, setPnl] = useState(null);
  const [profitability, setProfitability] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pnlRes, profRes] = await Promise.all([
        adminAccountingService.getProfitLoss(),
        adminAccountingService.getProductProfitability()
      ]);
      if (pnlRes.success) setPnl(pnlRes.data);
      if (profRes.success) setProfitability(profRes.data);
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
            Financial Reports & Statements
          </h1>
          <p className="text-secondary small mb-0">
            Income statement, profitability analysis, margins, and SKU cost breakdown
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

      {/* P&L Statement */}
      <div className="bb-admin-card p-4 mb-4">
        <h2 className="h5 fw-bold mb-4 pb-2 border-bottom text-dark">Profit & Loss Statement (Income Statement)</h2>
        <div className="row g-4">
          <div className="col-12 col-md-6">
            <h3 className="h6 text-secondary text-uppercase fw-bold mb-3">Revenue & Sales</h3>
            <ul className="list-group list-group-flush">
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between text-dark">
                <span>Gross Product Sales</span>
                <span className="fw-semibold">{formatBDT(pnl?.revenue?.grossSales)}</span>
              </li>
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between text-danger">
                <span>Discounts Given</span>
                <span>- {formatBDT(pnl?.revenue?.totalDiscount)}</span>
              </li>
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between text-dark">
                <span>Delivery Fees Collected</span>
                <span className="fw-semibold">{formatBDT(pnl?.revenue?.deliveryFeesCollected)}</span>
              </li>
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between fw-bold border-top pt-3 fs-6" style={{ color: 'var(--admin-primary, #650D23)' }}>
                <span>Total Net Revenue</span>
                <span>{formatBDT(pnl?.revenue?.totalRevenue)}</span>
              </li>
            </ul>
          </div>

          <div className="col-12 col-md-6">
            <h3 className="h6 text-secondary text-uppercase fw-bold mb-3">Profitability & Margins</h3>
            <ul className="list-group list-group-flush">
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between text-danger">
                <span>Cost of Goods Sold (COGS)</span>
                <span>- {formatBDT(pnl?.costOfGoodsSold)}</span>
              </li>
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between text-success fw-bold">
                <span>Gross Profit</span>
                <span>{formatBDT(pnl?.grossProfit)} ({pnl?.grossProfitMargin})</span>
              </li>
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between text-danger">
                <span>Operating Expenses (Overhead)</span>
                <span>- {formatBDT(pnl?.operatingExpenses)}</span>
              </li>
              <li className="list-group-item bg-transparent px-0 d-flex justify-content-between fw-bold border-top pt-3 fs-5">
                <span style={{ color: 'var(--admin-primary, #650D23)' }}>Net Profit</span>
                <span className={(pnl?.netProfit || 0) >= 0 ? 'text-success' : 'text-danger'}>
                  {formatBDT(pnl?.netProfit)} ({pnl?.netProfitMargin})
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Product Profitability Table */}
      <div className="bb-admin-card overflow-hidden">
        <div className="p-3 border-bottom">
          <h2 className="h6 fw-bold mb-0 text-dark">Product Profitability Breakdown</h2>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th className="text-center">Units Sold</th>
                <th className="text-end">Revenue</th>
                <th className="text-end">Total Cost</th>
                <th className="text-end">Gross Profit</th>
                <th className="text-end">Margin</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading product profitability...
                  </td>
                </tr>
              ) : profitability.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-5">
                    No product sales records to analyze.
                  </td>
                </tr>
              ) : (
                profitability.map((p, idx) => (
                  <tr key={idx}>
                    <td className="fw-semibold text-dark">{p.title}</td>
                    <td className="text-secondary small font-monospace">{p.sku}</td>
                    <td className="text-center fw-bold">{p.unitsSold}</td>
                    <td className="text-end fw-semibold text-dark">{formatBDT(p.revenue)}</td>
                    <td className="text-end text-danger">{formatBDT(p.cost)}</td>
                    <td className="text-end text-success fw-bold">{formatBDT(p.profit)}</td>
                    <td className="text-end fw-bold">{p.margin}</td>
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
