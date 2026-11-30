import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  Download,
  Eye,
  Printer,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShoppingBag,
  Calendar,
  AlertCircle,
  Truck,
  CheckSquare,
  Square
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from './components/StatusBadge';
import DispatchOrderModal from './components/DispatchOrderModal';

const STATUS_MAP = {
  pending: { label: 'Pending', badgeClass: 'bb-badge-orange' },
  confirmed: { label: 'Confirmed', badgeClass: 'bb-badge-blue' },
  processing: { label: 'Processing', badgeClass: 'bb-badge-purple' },
  packed: { label: 'Packed', badgeClass: 'bb-badge-indigo' },
  shipped: { label: 'Shipped', badgeClass: 'bb-badge-indigo' },
  delivered: { label: 'Delivered', badgeClass: 'bb-badge-green' },
  cancelled: { label: 'Cancelled', badgeClass: 'bb-badge-red' },
  returned: { label: 'Returned', badgeClass: 'bb-badge-amber' }
};

const PAYMENT_MAP = {
  unpaid: { label: 'Unpaid (COD)', badgeClass: 'bb-badge-red' },
  paid: { label: 'Paid', badgeClass: 'bb-badge-green' },
  partially_paid: { label: 'Partial', badgeClass: 'bb-badge-orange' },
  refunded: { label: 'Refunded', badgeClass: 'bb-badge-purple' }
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [dispatchModalOrder, setDispatchModalOrder] = useState(null);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [isBulkDispatch, setIsBulkDispatch] = useState(false);
  const navigate = useNavigate();

  const fetchOrders = async (page = 1) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        search: search.trim(),
        orderStatus: orderStatus !== 'all' ? orderStatus : undefined,
        paymentStatus: paymentStatus !== 'all' ? paymentStatus : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      };

      const res = await api.get('/admin/orders', { params });
      if (res.data?.success) {
        setOrders(res.data.data.orders);
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      console.error('Fetch orders error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(1);
  }, [orderStatus, paymentStatus, startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOrders(1);
  };

  const toggleSelectOrder = (id) => {
    setSelectedOrderIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedOrderIds.length === orders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(orders.map(o => o._id));
    }
  };

  const handleExportCsv = () => {
    const queryParams = new URLSearchParams({
      search: search.trim(),
      orderStatus: orderStatus !== 'all' ? orderStatus : '',
      paymentStatus: paymentStatus !== 'all' ? paymentStatus : '',
      startDate,
      endDate
    });
    window.open(`/api/v1/admin/orders/export?${queryParams.toString()}`, '_blank');
  };

  return (
    <div className="bb-admin-page">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Orders Management
          </h1>
          <p className="text-secondary small mb-0">
            Total Orders: <strong className="text-dark">{pagination.total}</strong> orders recorded
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={handleExportCsv}
            style={{ height: '44px', fontWeight: 600 }}
          >
            <Download size={18} /> Export CSV
          </button>
          <button
            type="button"
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => fetchOrders(pagination.page)}
            style={{ height: '44px' }}
          >
            <RefreshCw size={18} /> Refresh
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bb-admin-card p-3 p-md-4 mb-4">
        <form onSubmit={handleSearchSubmit} className="row g-3 align-items-end">
          <div className="col-12 col-md-4 col-lg-3">
            <label className="form-label small fw-bold text-secondary mb-1">Search Orders</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0">
                <Search size={16} className="text-secondary" />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Order #, name, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small fw-bold text-secondary mb-1">Order Status</label>
            <select
              className="form-select"
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="packed">Packed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="returned">Returned</option>
            </select>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small fw-bold text-secondary mb-1">Payment Status</label>
            <select
              className="form-select"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              <option value="all">All Payments</option>
              <option value="unpaid">Unpaid (COD)</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small fw-bold text-secondary mb-1">From Date</label>
            <input
              type="date"
              className="form-control"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small fw-bold text-secondary mb-1">To Date</label>
            <input
              type="date"
              className="form-control"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="col-12 col-md-4 col-lg-1">
            <button
              type="submit"
              className="btn btn-secondary w-100 fw-bold d-flex align-items-center justify-content-center"
              style={{ height: '46px' }}
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {/* Bulk Action Toolbar */}
      {selectedOrderIds.length > 0 && (
        <div className="alert alert-info py-2 px-3 mb-3 d-flex justify-content-between align-items-center border-0 shadow-sm rounded-3">
          <span className="fw-bold small">{selectedOrderIds.length} order(s) selected for bulk dispatch</span>
          <button
            type="button"
            className="btn btn-burgundy btn-sm text-white fw-bold d-flex align-items-center gap-2"
            onClick={() => {
              setIsBulkDispatch(true);
              setDispatchModalOrder(null);
              setIsDispatchModalOpen(true);
            }}
            style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
          >
            <Truck size={16} /> Bulk Send to Courier
          </button>
        </div>
      )}

      {/* Orders Table */}
      <div className="bb-admin-card overflow-hidden">
        <div className="table-responsive">
          <table className="table align-middle mb-0 bb-admin-table table-hover">
            <thead>
              <tr>
                <th style={{ width: '40px' }} className="text-center">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={orders.length > 0 && selectedOrderIds.length === orders.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th>Order Number</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>Date</th>
                <th className="text-end">Total Amount</th>
                <th className="text-center">Payment</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-secondary">
                    <ShoppingBag size={40} className="mb-2 text-muted d-block mx-auto" />
                    No orders found matching your criteria.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isEligibleForCourier = !['cancelled', 'returned', 'shipped', 'delivered'].includes(order.orderStatus) && !order.courier?.consignmentId;
                  const isShipped = order.orderStatus === 'shipped' || Boolean(order.courier?.consignmentId);

                  return (
                    <tr key={order._id}>
                      <td className="text-center">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedOrderIds.includes(order._id)}
                          onChange={() => toggleSelectOrder(order._id)}
                        />
                      </td>
                      <td className="fw-bold font-monospace">
                        <Link
                          to={`/admin/orders/${order._id}`}
                          className="text-decoration-none"
                          style={{ color: 'var(--admin-primary, #650D23)' }}
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="fw-semibold text-dark">{order.customerName}</td>
                      <td className="text-secondary">{order.customerPhone}</td>
                      <td className="small text-secondary">
                        {new Date(order.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="text-end fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                        ৳{((order.totalAmount || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="text-center">
                        <StatusBadge
                          status={order.paymentStatus}
                          label={order.paymentStatus === 'unpaid' ? 'Unpaid (COD)' : undefined}
                        />
                      </td>
                      <td className="text-center">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="text-center">
                        <div className="d-flex justify-content-center gap-1 flex-wrap">
                          {isEligibleForCourier && (
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                              title="Send to Courier"
                              onClick={() => {
                                setDispatchModalOrder(order);
                                setIsBulkDispatch(false);
                                setIsDispatchModalOpen(true);
                              }}
                              style={{ padding: '6px 10px' }}
                            >
                              <Truck size={14} /> Send
                            </button>
                          )}
                          {isShipped && (
                            <span
                              className="badge bg-light text-primary border d-inline-flex align-items-center gap-1"
                              title={order.courier?.consignmentId || 'Dispatched'}
                              style={{ padding: '6px 8px' }}
                            >
                              <Truck size={12} /> {order.courier?.provider?.toUpperCase() || 'Dispatched'}
                            </span>
                          )}
                          <Link
                            to={`/admin/orders/${order._id}`}
                            className="btn btn-action-view btn-sm d-flex align-items-center gap-1"
                            title="View Details"
                            style={{ padding: '6px 10px' }}
                          >
                            <Eye size={15} /> View
                          </Link>
                          <a
                            href={`/api/v1/admin/orders/${order._id}/invoice`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                            title="Print Memo / Invoice"
                            style={{ padding: '6px 10px' }}
                          >
                            <Printer size={15} /> Memo
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center p-3 border-top small bg-light">
            <span className="text-secondary">
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} items)
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                disabled={pagination.page <= 1 || loading}
                onClick={() => fetchOrders(pagination.page - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                disabled={pagination.page >= pagination.totalPages || loading}
                onClick={() => fetchOrders(pagination.page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dispatch Order Modal */}
      <DispatchOrderModal
        isOpen={isDispatchModalOpen}
        onClose={() => {
          setIsDispatchModalOpen(false);
          setDispatchModalOrder(null);
        }}
        order={dispatchModalOrder}
        isBulk={isBulkDispatch}
        orderIds={selectedOrderIds}
        onDispatched={() => {
          fetchOrders(pagination.page);
          setSelectedOrderIds([]);
        }}
      />
    </div>
  );
}
