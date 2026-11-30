import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminInvoiceService from '../services/adminInvoiceService';
import adminAccountingService from '../services/adminAccountingService';
import StatusBadge from './components/StatusBadge';
import {
  Plus,
  RefreshCw,
  Search,
  Printer,
  DollarSign,
  CheckCircle,
  XCircle,
  FileText
} from 'lucide-react';

export default function AdminInvoicesList() {
  const [invoices, setInvoices] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Record Payment Modal State
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payAccountId, setPayAccountId] = useState('');
  const [accounts, setAccounts] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminInvoiceService.getInvoices({
        page,
        limit: 15,
        search,
        salesChannel: channelFilter,
        orderStatus: statusFilter
      });
      if (res.success) {
        setInvoices(res.data);
        setTotal(res.pagination.total);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, channelFilter, statusFilter]);

  useEffect(() => {
    adminAccountingService.getFinancialAccounts().then((res) => {
      if (res.success) {
        setAccounts(res.data.filter((a) => a.type !== 'courier_receivable'));
        const defaultAcc = res.data.find((a) => a.isDefault) || res.data[0];
        if (defaultAcc) setPayAccountId(defaultAcc._id);
      }
    });
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadData();
  };

  const handleOpenPayment = (inv) => {
    setSelectedInvoice(inv);
    setPayAmount(String(inv.outstandingAmount / 100));
    setPaymentModal(true);
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!payAmount || Number(payAmount) <= 0) return;
    try {
      await adminInvoiceService.recordPayment(selectedInvoice._id, {
        amount: Math.round(Number(payAmount) * 100),
        paymentMethod: payMethod,
        receivingAccountId: payAccountId
      });
      setPaymentModal(false);
      loadData();
      alert('Payment recorded successfully.');
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleFulfill = async (id) => {
    if (!window.confirm('Mark this invoice as delivered and deduct items from inventory?')) return;
    try {
      await adminInvoiceService.fulfillInvoice(id);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this invoice and restore any deducted inventory?')) return;
    try {
      await adminInvoiceService.cancelInvoice(id);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const formatBDT = (poisha) => '৳' + (Math.round(poisha || 0) / 100).toLocaleString('en-US');

  return (
    <div className="admin-invoices-workspace">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: '#1F2937' }}>
            All Sales & Invoices
          </h1>
          <p className="text-secondary small mb-0">
            View, track and record payments for website and multichannel sales
          </p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary btn-sm shadow-sm" onClick={loadData}>
            <RefreshCw size={15} className="me-1" /> Refresh
          </button>
          <Link to="/admin/invoices/create" className="btn btn-primary btn-sm shadow-sm">
            <Plus size={16} className="me-1" /> Create Invoice
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bb-admin-card p-3 mb-4">
        <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-light text-secondary">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by invoice #, customer name, phone, or reference..."
              />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={channelFilter}
              onChange={(e) => { setChannelFilter(e.target.value); setPage(1); }}
            >
              <option value="all">All Channels</option>
              <option value="website">Website Storefront</option>
              <option value="facebook">Facebook</option>
              <option value="instagram">Instagram</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="physical_shop">Physical Shop</option>
              <option value="direct_customer">Direct Customer</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            >
              <option value="all">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="delivered">Delivered</option>
              <option value="draft">Draft</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="col-12 col-md-1">
            <button type="submit" className="btn btn-outline-secondary w-100">
              Filter
            </button>
          </div>
        </form>
      </div>

      {/* Data Table */}
      <div className="bb-admin-table-wrapper mb-4">
        <div className="table-responsive">
          <table className="bb-admin-table">
            <thead>
              <tr>
                <th>Invoice / Date</th>
                <th>Channel</th>
                <th>Customer Details</th>
                <th className="text-end">Total Amount</th>
                <th className="text-end">Paid Amount</th>
                <th className="text-end">Amount Due</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center text-muted py-4">
                    No sales invoices found matching the criteria.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv._id}>
                    <td>
                      <div className="fw-bold" style={{ color: '#650D23' }}>
                        {inv.invoiceNumber || inv.orderNumber}
                      </div>
                      <div className="text-secondary small">
                        {new Date(inv.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </td>
                    <td>
                      <span className="badge bb-badge-neutral text-uppercase">
                        {inv.salesChannel || 'website'}
                      </span>
                    </td>
                    <td>
                      <div className="fw-medium text-dark">{inv.customerName}</div>
                      <div className="text-secondary small">{inv.customerPhone}</div>
                    </td>
                    <td className="text-end fw-bold text-dark">
                      {formatBDT(inv.totalAmount)}
                    </td>
                    <td className="text-end text-success fw-semibold">
                      {formatBDT(inv.paidAmount)}
                    </td>
                    <td className="text-end text-danger fw-bold">
                      {formatBDT(inv.outstandingAmount)}
                    </td>
                    <td>
                      <StatusBadge status={inv.orderStatus} />
                    </td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <a
                          href={`/api/v1/admin/invoices/${inv._id}/print`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline-secondary py-1 px-2"
                          title="Print Customer Invoice"
                        >
                          <Printer size={15} />
                        </a>
                        {inv.outstandingAmount > 0 && inv.orderStatus !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary py-1 px-2 text-success"
                            title="Receive Payment"
                            onClick={() => handleOpenPayment(inv)}
                          >
                            <DollarSign size={15} />
                          </button>
                        )}
                        {inv.orderStatus !== 'delivered' && inv.orderStatus !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary py-1 px-2 text-primary"
                            title="Mark Delivered & Deduct Stock"
                            onClick={() => handleFulfill(inv._id)}
                          >
                            <CheckCircle size={15} />
                          </button>
                        )}
                        {inv.orderStatus !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary py-1 px-2 text-danger"
                            title="Cancel Invoice"
                            onClick={() => handleCancel(inv._id)}
                          >
                            <XCircle size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {paymentModal && selectedInvoice && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title h6 fw-bold">
                  Receive Payment — {selectedInvoice.invoiceNumber || selectedInvoice.orderNumber}
                </h5>
                <button type="button" className="btn-close" onClick={() => setPaymentModal(false)}></button>
              </div>
              <form onSubmit={handleSubmitPayment}>
                <div className="modal-body p-4">
                  <div className="d-flex justify-content-between p-3 rounded mb-3 bg-light border small">
                    <div>Grand Total: <strong className="text-dark">{formatBDT(selectedInvoice.totalAmount)}</strong></div>
                    <div>Due Amount: <strong className="text-danger">{formatBDT(selectedInvoice.outstandingAmount)}</strong></div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small">Payment Amount (BDT)</label>
                    <input
                      type="number"
                      step="1"
                      className="form-control"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small">Payment Method</label>
                    <select
                      className="form-select"
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                    >
                      <option value="cash">Cash</option>
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                      <option value="bank_transfer">Bank Transfer</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small">Receiving Account</label>
                    <select
                      className="form-select"
                      value={payAccountId}
                      onChange={(e) => setPayAccountId(e.target.value)}
                    >
                      {accounts.map((a) => (
                        <option key={a._id} value={a._id}>{a.name} ({formatBDT(a.balance)})</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setPaymentModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Record Payment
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
