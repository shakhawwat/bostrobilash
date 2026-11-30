import React, { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  FilePlus,
  Package,
  ShoppingBag,
  Receipt,
  ShoppingCart,
  Users,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Wallet,
  Clock,
  CheckCircle2,
  Boxes,
  Truck
} from 'lucide-react';
import adminDashboardService from '../services/adminDashboardService';
import StatusBadge from './components/StatusBadge';

export default function AdminDashboard() {
  const { admin } = useOutletContext() || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchStats = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await adminDashboardService.getDashboardStats();
      if (res && res.success) {
        setData(res.data);
      } else {
        throw new Error('Failed to load dashboard statistics.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Network connection issue.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const stats = data?.inventoryStats || {};
  const biz = data?.businessOverview || {};
  const recentOrders = data?.recentOrders?.items || [];
  const lowStockItems = data?.lowStockItems || [];

  const formatBDT = (poisha) => {
    return '৳' + (Math.round(poisha || 0) / 100).toLocaleString('en-US');
  };

  return (
    <div className="admin-dashboard-view">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: '#1F2937' }}>
            Business Overview
          </h1>
          <p className="text-secondary small mb-0">
            Welcome back, {admin?.name || 'Administrator'}. Here is what is happening with your store.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
          onClick={() => fetchStats(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          <span>Refresh Data</span>
        </button>
      </div>

      {error && (
        <div className="alert alert-danger py-2 mb-4 rounded" role="alert">
          {error}
        </div>
      )}

      {/* Primary Financial KPI Cards */}
      <div className="row g-3 mb-4">
        {/* Total Sales */}
        {biz.totalSales?.available && (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-2">
            <div className="bb-stat-card bb-stat-card-blue">
              <div className="d-flex justify-content-between align-items-start">
                <span className="stat-label">Total Sales (Delivered)</span>
                <span className="bb-icon-box bb-icon-box-blue">
                  <TrendingUp size={20} />
                </span>
              </div>
              <div className="stat-value" style={{ color: 'var(--admin-blue)' }}>
                {formatBDT(biz.totalSales?.amountPoisha)}
              </div>
              <div className="stat-hint">
                Completed & delivered customer sales
              </div>
            </div>
          </div>
        )}

        {/* Net Profit */}
        {biz.netProfit?.available && (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-2">
            <div className={`bb-stat-card ${(biz.netProfit?.amountPoisha || 0) >= 0 ? 'bb-stat-card-green' : 'bb-stat-card-red'}`}>
              <div className="d-flex justify-content-between align-items-start">
                <span className="stat-label">Estimated Net Profit</span>
                <span className={`bb-icon-box ${(biz.netProfit?.amountPoisha || 0) >= 0 ? 'bb-icon-box-green' : 'bb-icon-box-red'}`}>
                  <DollarSign size={20} />
                </span>
              </div>
              <div className="stat-value" style={{ color: (biz.netProfit?.amountPoisha || 0) >= 0 ? 'var(--admin-green)' : 'var(--admin-red)' }}>
                {formatBDT(biz.netProfit?.amountPoisha)}
              </div>
              <div className="stat-hint">
                Gross profit minus recorded expenses
              </div>
            </div>
          </div>
        )}

        {/* Cash & Bank Balance */}
        {biz.cashBalance?.available && (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-2">
            <div className="bb-stat-card bb-stat-card-teal">
              <div className="d-flex justify-content-between align-items-start">
                <span className="stat-label">Cash & Bank Balance</span>
                <span className="bb-icon-box bb-icon-box-teal">
                  <Wallet size={20} />
                </span>
              </div>
              <div className="stat-value" style={{ color: 'var(--admin-teal)' }}>
                {formatBDT(biz.cashBalance?.amountPoisha)}
              </div>
              <div className="stat-hint">
                In cash drawers, bank & mobile wallets
              </div>
            </div>
          </div>
        )}

        {/* Total Expenses */}
        {biz.totalExpenses?.available && (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-2">
            <div className="bb-stat-card bb-stat-card-red">
              <div className="d-flex justify-content-between align-items-start">
                <span className="stat-label">Total Expenses</span>
                <span className="bb-icon-box bb-icon-box-red">
                  <Receipt size={20} />
                </span>
              </div>
              <div className="stat-value" style={{ color: 'var(--admin-red)' }}>
                {formatBDT(biz.totalExpenses?.amountPoisha)}
              </div>
              <div className="stat-hint">
                Total operating & store expenses
              </div>
            </div>
          </div>
        )}

        {/* Inventory Value */}
        {biz.inventoryValue?.available && (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-2">
            <div className="bb-stat-card bb-stat-card-purple">
              <div className="d-flex justify-content-between align-items-start">
                <span className="stat-label">Inventory Valuation</span>
                <span className="bb-icon-box bb-icon-box-purple">
                  <Boxes size={20} />
                </span>
              </div>
              <div className="stat-value" style={{ color: 'var(--admin-purple)' }}>
                {formatBDT(biz.inventoryValue?.amountPoisha)}
              </div>
              <div className="stat-hint">
                Total purchase cost value of stock
              </div>
            </div>
          </div>
        )}

        {/* Money to Receive (COD & Outstanding) */}
        {biz.outstandingCod?.available && (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-2">
            <div className="bb-stat-card bb-stat-card-orange">
              <div className="d-flex justify-content-between align-items-start">
                <span className="stat-label">Money to Receive (COD)</span>
                <span className="bb-icon-box bb-icon-box-orange">
                  <Clock size={20} />
                </span>
              </div>
              <div className="stat-value" style={{ color: 'var(--admin-orange)' }}>
                {formatBDT(biz.outstandingCod?.amountPoisha)}
              </div>
              <div className="stat-hint">
                Pending courier cash settlements
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Business Actions */}
      <div className="bb-admin-card p-3 mb-4">
        <h2 className="h6 fw-bold mb-3" style={{ color: '#172033' }}>
          Quick Actions
        </h2>
        <div className="row g-3">
          <div className="col-6 col-md-4 col-lg-2">
            <Link to="/admin/invoices/create" className="btn btn-outline-secondary w-100 h-100 py-3 d-flex flex-column align-items-center gap-2 text-decoration-none border shadow-xs" style={{ backgroundColor: '#FFFFFF' }}>
              <span className="bb-icon-box bb-icon-box-burgundy">
                <FilePlus size={20} />
              </span>
              <span className="small fw-semibold text-dark">Create Invoice</span>
            </Link>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <Link to="/admin/products" className="btn btn-outline-secondary w-100 h-100 py-3 d-flex flex-column align-items-center gap-2 text-decoration-none border shadow-xs" style={{ backgroundColor: '#FFFFFF' }}>
              <span className="bb-icon-box bb-icon-box-blue">
                <Package size={20} />
              </span>
              <span className="small fw-semibold text-dark">Add Product</span>
            </Link>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <Link to="/admin/purchases" className="btn btn-outline-secondary w-100 h-100 py-3 d-flex flex-column align-items-center gap-2 text-decoration-none border shadow-xs" style={{ backgroundColor: '#FFFFFF' }}>
              <span className="bb-icon-box bb-icon-box-purple">
                <ShoppingBag size={20} />
              </span>
              <span className="small fw-semibold text-dark">Record Purchase</span>
            </Link>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <Link to="/admin/expenses" className="btn btn-outline-secondary w-100 h-100 py-3 d-flex flex-column align-items-center gap-2 text-decoration-none border shadow-xs" style={{ backgroundColor: '#FFFFFF' }}>
              <span className="bb-icon-box bb-icon-box-red">
                <Receipt size={20} />
              </span>
              <span className="small fw-semibold text-dark">Add Expense</span>
            </Link>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <Link to="/admin/cod-settlements" className="btn btn-outline-secondary w-100 h-100 py-3 d-flex flex-column align-items-center gap-2 text-decoration-none border shadow-xs" style={{ backgroundColor: '#FFFFFF' }}>
              <span className="bb-icon-box bb-icon-box-teal">
                <Truck size={20} />
              </span>
              <span className="small fw-semibold text-dark">Courier Payment</span>
            </Link>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <Link to="/admin/orders" className="btn btn-outline-secondary w-100 h-100 py-3 d-flex flex-column align-items-center gap-2 text-decoration-none border shadow-xs" style={{ backgroundColor: '#FFFFFF' }}>
              <span className="bb-icon-box bb-icon-box-blue">
                <ShoppingCart size={20} />
              </span>
              <span className="small fw-semibold text-dark">View Orders</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Action Items & Attention */}
      <div className="row g-4 mb-4">
        {/* Needs Your Attention */}
        <div className="col-12 col-lg-6">
          <div className="bb-admin-card h-100 mb-0">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h6 fw-bold mb-0" style={{ color: '#1F2937' }}>
                Needs Your Attention
              </h2>
            </div>

            <div className="d-flex flex-column gap-2">
              {/* Pending Orders */}
              <Link
                to="/admin/orders"
                className="d-flex justify-content-between align-items-center p-3 rounded text-decoration-none border"
                style={{ backgroundColor: '#FFF3E5', borderColor: '#FED7AA' }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div className="bb-icon-box bb-icon-box-orange" style={{ width: '38px', height: '38px' }}>
                    <ShoppingCart size={18} />
                  </div>
                  <div>
                    <div className="fw-semibold text-dark">Pending Customer Orders</div>
                    <div className="small text-secondary">Orders waiting for confirmation</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className="bb-attention-counter" style={{ backgroundColor: '#9A3412', color: '#FFFFFF' }}>
                    {biz.pendingOrders?.count || 0}
                  </span>
                  <ArrowRight size={16} color="#C2410C" />
                </div>
              </Link>

              {/* Low Stock Items */}
              <Link
                to="/admin/inventory"
                className="d-flex justify-content-between align-items-center p-3 rounded text-decoration-none border"
                style={{ backgroundColor: '#FFF0F0', borderColor: '#FECACA' }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div className="bb-icon-box bb-icon-box-red" style={{ width: '38px', height: '38px' }}>
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <div className="fw-semibold text-dark">Low Stock Warnings</div>
                    <div className="small text-secondary">Products with 5 or fewer items left</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className="bb-attention-counter" style={{ backgroundColor: '#B91C1C', color: '#FFFFFF' }}>
                    {Math.max(stats.lowStockVariants || 0, lowStockItems.length)}
                  </span>
                  <ArrowRight size={16} color="#B91C1C" />
                </div>
              </Link>

              {/* Unread Live Chat */}
              <Link
                to="/admin/live-chat"
                className="d-flex justify-content-between align-items-center p-3 rounded text-decoration-none border"
                style={{ backgroundColor: '#EAF1FF', borderColor: '#BFDBFE' }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div className="bb-icon-box bb-icon-box-blue" style={{ width: '38px', height: '38px' }}>
                    <Clock size={18} />
                  </div>
                  <div>
                    <div className="fw-semibold text-dark">Customer Support Messages</div>
                    <div className="small text-secondary">Conversations waiting for staff reply</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className="bb-attention-counter" style={{ backgroundColor: '#1D4ED8', color: '#FFFFFF' }}>
                    {biz.unreadMessages?.count || 0}
                  </span>
                  <ArrowRight size={16} color="#2563EB" />
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Low Stock Products List */}
        <div className="col-12 col-lg-6">
          <div className="bb-admin-card h-100 mb-0">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h6 fw-bold mb-0" style={{ color: '#1F2937' }}>
                Low Stock Inventory ({lowStockItems.length})
              </h2>
              <Link to="/admin/inventory" className="small text-decoration-none fw-semibold" style={{ color: '#650D23' }}>
                View All Stock →
              </Link>
            </div>

            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr className="text-secondary small">
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Size / Color</th>
                    <th className="text-end">Stock Left</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center text-muted py-3">
                        All products have healthy inventory levels.
                      </td>
                    </tr>
                  ) : (
                    lowStockItems.slice(0, 5).map((item) => (
                      <tr key={item._id}>
                        <td className="fw-medium text-dark">{item.productName}</td>
                        <td className="text-secondary small">{item.variantSku || item.productSku}</td>
                        <td className="text-secondary small">{item.size || '-'}</td>
                        <td className="text-end">
                          <StatusBadge type="stock" status={item.stock} label={`${item.stock} left`} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bb-admin-card p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h6 fw-bold mb-0" style={{ color: '#1F2937' }}>
            Recent Orders
          </h2>
          <Link to="/admin/orders" className="small text-decoration-none fw-semibold" style={{ color: '#650D23' }}>
            View All Orders →
          </Link>
        </div>

        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr className="text-secondary small">
                <th>Order Number</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>Order Status</th>
                <th>Payment</th>
                <th className="text-end">Total Amount</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-3">
                    No recent orders found.
                  </td>
                </tr>
              ) : (
                recentOrders.map((ord) => (
                  <tr key={ord._id}>
                    <td className="fw-bold" style={{ color: '#650D23' }}>
                      {ord.orderNumber}
                    </td>
                    <td className="fw-medium text-dark">{ord.customerName}</td>
                    <td className="text-secondary small">{ord.customerPhone}</td>
                    <td>
                      <StatusBadge status={ord.orderStatus} />
                    </td>
                    <td>
                      <StatusBadge status={ord.paymentStatus} />
                    </td>
                    <td className="text-end fw-bold text-dark">
                      {formatBDT(ord.totalAmount)}
                    </td>
                    <td className="text-end">
                      <Link to={`/admin/orders/${ord._id}`} className="btn btn-action-view btn-sm py-1 px-3">
                        Details
                      </Link>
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
