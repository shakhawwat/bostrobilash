import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Phone,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  X
} from 'lucide-react';
import api from '../services/api';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Drawer / Modal for viewing specific customer's orders
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingCustomerOrders, setLoadingCustomerOrders] = useState(false);

  const fetchCustomers = async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/customers', {
        params: { page, limit: 15, search: search.trim() }
      });
      if (res.data?.success) {
        setCustomers(res.data.data.customers);
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      console.error('Fetch customers error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(1);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCustomers(1);
  };

  const handleViewCustomerOrders = async (phone) => {
    setSelectedPhone(phone);
    setLoadingCustomerOrders(true);
    try {
      const res = await api.get(`/admin/customers/${phone}/orders`);
      if (res.data?.success) {
        setCustomerOrders(res.data.data);
      }
    } catch (err) {
      console.error('Fetch customer orders error:', err);
    } finally {
      setLoadingCustomerOrders(false);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Customer Directory
          </h1>
          <p className="text-secondary small mb-0">
            Total Customers: <strong className="text-dark">{pagination.total}</strong> guest shoppers recorded
          </p>
        </div>
        <div>
          <button
            type="button"
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => fetchCustomers(pagination.page)}
            style={{ height: '44px' }}
          >
            <RefreshCw size={18} /> Refresh
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bb-admin-card p-3 p-md-4 mb-4">
        <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Search by customer name or phone number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-2">
            <button
              type="submit"
              className="btn btn-secondary w-100 fw-bold"
              style={{ height: '46px' }}
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Customers Table */}
      <div className="bb-admin-card overflow-hidden">
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone Number</th>
                <th className="text-center">Total Orders</th>
                <th className="text-center">Completed</th>
                <th className="text-center">Cancelled</th>
                <th className="text-end">Total Spent (BDT)</th>
                <th>Last Order Date</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-5 text-secondary">
                    <Users size={40} className="mb-2 text-muted d-block mx-auto" />
                    No customers found matching your search.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id}>
                    <td className="fw-semibold text-dark">{c.customerName || 'Guest Shopper'}</td>
                    <td className="font-monospace text-secondary">{c.customerPhone}</td>
                    <td className="text-center fw-bold text-dark">{c.totalOrders}</td>
                    <td className="text-center text-success fw-bold">{c.completedOrders}</td>
                    <td className="text-center text-danger">{c.cancelledOrders}</td>
                    <td className="text-end fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                      ৳{((c.totalCompletedSpend || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="small text-secondary">
                      {c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '—'}
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                        onClick={() => handleViewCustomerOrders(c.customerPhone)}
                        style={{ padding: '6px 12px', fontWeight: 600 }}
                      >
                        <Eye size={16} /> View Orders
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center p-3 border-top small bg-light">
            <span className="text-secondary">
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} customers)
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={pagination.page <= 1 || loading}
                onClick={() => fetchCustomers(pagination.page - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={pagination.page >= pagination.totalPages || loading}
                onClick={() => fetchCustomers(pagination.page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Customer Orders Modal / Flyout */}
      {selectedPhone && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Customer Orders ({selectedPhone})
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedPhone(null)}
                ></button>
              </div>
              <div className="modal-body p-4">
                {loadingCustomerOrders ? (
                  <div className="py-4 text-center text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading orders...
                  </div>
                ) : customerOrders.length === 0 ? (
                  <div className="text-secondary text-center py-4">No orders found for this customer.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle bb-admin-table mb-0">
                      <thead>
                        <tr>
                          <th>Order Number</th>
                          <th>Date</th>
                          <th className="text-end">Total Amount</th>
                          <th className="text-center">Status</th>
                          <th className="text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customerOrders.map((ord) => (
                          <tr key={ord._id}>
                            <td className="fw-bold font-monospace" style={{ color: 'var(--admin-primary, #650D23)' }}>
                              {ord.orderNumber}
                            </td>
                            <td className="small text-secondary">
                              {new Date(ord.createdAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                            </td>
                            <td className="text-end fw-semibold text-dark">
                              ৳{((ord.totalAmount || 0) / 100).toFixed(2)}
                            </td>
                            <td className="text-center">
                              <span className="badge bg-light text-dark border">
                                {ord.orderStatus}
                              </span>
                            </td>
                            <td className="text-center">
                              <Link
                                to={`/admin/orders/${ord._id}`}
                                className="btn btn-sm btn-outline-secondary"
                                style={{ padding: '4px 10px' }}
                              >
                                View Order →
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer border-top bg-light">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedPhone(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
