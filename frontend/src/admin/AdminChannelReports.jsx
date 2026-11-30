import React, { useState, useEffect } from 'react';
import adminInvoiceService from '../services/adminInvoiceService';
import { RefreshCw, Download, BarChart2 } from 'lucide-react';

export default function AdminChannelReports() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminInvoiceService.getChannelReport();
      if (res.success) setData(res.data);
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

  const CHANNEL_NAMES = {
    website: 'Online Store (Website)',
    facebook: 'Facebook Messenger / Page',
    instagram: 'Instagram Direct',
    whatsapp: 'WhatsApp Business',
    physical_shop: 'Physical Showroom / Outlet',
    direct_customer: 'Direct Personal Customer',
    tiktok: 'TikTok Shop',
    threads: 'Threads',
    other: 'Other Channel'
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Multichannel Sales & Performance
          </h1>
          <p className="text-secondary small mb-0">
            Compare sales performance across Website, Facebook, WhatsApp, and Physical Showroom
          </p>
        </div>
        <button
          className="bb-btn-primary d-flex align-items-center gap-2"
          onClick={loadData}
          style={{ height: '44px' }}
        >
          <RefreshCw size={18} /> Refresh
        </button>
      </div>

      <div className="bb-admin-card overflow-hidden">
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Channel / Platform</th>
                <th className="text-center">Orders</th>
                <th className="text-center">Qty Sold</th>
                <th className="text-end">Gross Sales</th>
                <th className="text-end">Discounts</th>
                <th className="text-end">Net Sales</th>
                <th className="text-end">Collected</th>
                <th className="text-end">Due</th>
                <th className="text-end text-success">Gross Profit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading channel metrics...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center text-secondary py-5">
                    No multichannel data recorded yet.
                  </td>
                </tr>
              ) : (
                data.map((row) => (
                  <tr key={row.channel}>
                    <td className="fw-semibold text-dark">{CHANNEL_NAMES[row.channel] || row.channel}</td>
                    <td className="text-center fw-bold">{row.ordersCount}</td>
                    <td className="text-center text-secondary">{row.quantitySold} units</td>
                    <td className="text-end text-secondary">{formatBDT(row.grossSales)}</td>
                    <td className="text-end text-danger">{row.discounts > 0 ? `- ${formatBDT(row.discounts)}` : '—'}</td>
                    <td className="text-end fw-bold text-dark">{formatBDT(row.netSales)}</td>
                    <td className="text-end text-success fw-medium">{formatBDT(row.collectedPayments)}</td>
                    <td className="text-end text-danger fw-medium">{row.outstandingPayments > 0 ? formatBDT(row.outstandingPayments) : '—'}</td>
                    <td className="text-end fw-bold text-success">{formatBDT(row.grossProfit)}</td>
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
