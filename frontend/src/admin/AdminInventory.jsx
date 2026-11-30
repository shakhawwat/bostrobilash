import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Search,
  AlertTriangle,
  History,
  CheckCircle2,
  AlertCircle,
  Plus,
  Minus,
  RefreshCw,
  Filter
} from 'lucide-react';
import adminInventoryService from '../services/adminInventoryService';
import adminAuthService from '../services/adminAuthService';
import StatusLabel from './components/StatusLabel';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import { getImageUrl } from '../utils/imageUtils';

export default function AdminInventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'low-stock' | 'out-of-stock'
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });

  // Notifications
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Stock Adjustment Modal
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustType, setAdjustType] = useState('add'); // 'add' | 'reduce'
  const [adjustQuantity, setAdjustQuantity] = useState(1);
  const [adjustReason, setAdjustReason] = useState('New stock intake');
  const [adjusting, setAdjusting] = useState(false);

  // History Drawer / Modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchInventory = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminInventoryService.getInventory({
        page,
        limit: 20,
        search,
        filter: filterTab !== 'all' ? filterTab : undefined
      });
      if (res && res.success) {
        setInventory(res.data);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory(1);
  }, [search, filterTab]);

  const handleOpenAdjust = (item) => {
    setAdjustTarget(item);
    setAdjustType('add');
    setAdjustQuantity(1);
    setAdjustReason('New stock intake');
    setError(null);
    setSuccessMsg(null);
  };

  const handleCloseAdjust = () => {
    setAdjustTarget(null);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;

    try {
      setAdjusting(true);
      setError(null);

      const qty = parseInt(adjustQuantity, 10);
      if (isNaN(qty) || qty <= 0) {
        setError('Please enter a valid stock quantity.');
        return;
      }

      const finalAdjustment = adjustType === 'reduce' ? -qty : qty;
      const csrf = await adminAuthService.getCsrfToken();

      const res = await adminInventoryService.adjustStock(
        {
          variantId: adjustTarget._id,
          adjustment: finalAdjustment,
          reason: adjustReason
        },
        csrf.csrfToken
      );

      if (res && res.success) {
        setSuccessMsg(`Stock adjusted successfully. New stock: ${res.data.newStock} units.`);
        handleCloseAdjust();
        fetchInventory(pagination.page);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Stock adjustment failed.');
    } finally {
      setAdjusting(false);
    }
  };

  const handleOpenHistory = async () => {
    try {
      setHistoryOpen(true);
      setHistoryLoading(true);
      const res = await adminInventoryService.getInventoryHistory({ limit: 30 });
      if (res && res.success) {
        setHistoryItems(res.data);
      }
    } catch (err) {
      setError('Failed to load inventory history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Inventory & Stock Control
          </h1>
          <p className="text-secondary small mb-0">
            Monitor variant stocks, reserved customer orders, and adjust stock quantities
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={handleOpenHistory}
            style={{ height: '44px', fontWeight: 600 }}
          >
            <History size={18} />
            <span>Stock History</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2 mb-4" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success d-flex align-items-center gap-2 mb-4" role="alert">
          <CheckCircle2 size={18} className="flex-shrink-0 text-success" />
          <div>{successMsg}</div>
        </div>
      )}

      {/* Tabs and Filters */}
      <div className="bb-admin-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div className="btn-group">
            <button
              type="button"
              className={`btn btn-sm ${filterTab === 'all' ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => setFilterTab('all')}
              style={{ height: '38px', fontWeight: 600 }}
            >
              All Inventory
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterTab === 'low-stock' ? 'btn-warning' : 'btn-outline-secondary'}`}
              onClick={() => setFilterTab('low-stock')}
              style={{ height: '38px', fontWeight: 600 }}
            >
              Low Stock (≤ 5)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterTab === 'out-of-stock' ? 'btn-danger' : 'btn-outline-secondary'}`}
              onClick={() => setFilterTab('out-of-stock')}
              style={{ height: '38px', fontWeight: 600 }}
            >
              Out of Stock (0)
            </button>
          </div>

          <div className="input-group" style={{ maxWidth: '340px' }}>
            <span className="input-group-text bg-white border-end-0 text-secondary">
              <Search size={16} />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Search product or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bb-admin-card overflow-hidden mb-4">
        {loading ? (
          <div className="py-5 text-center text-secondary">
            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
            Loading inventory...
          </div>
        ) : inventory.length === 0 ? (
          <div className="text-center py-5 text-secondary">
            <Boxes size={40} className="mb-2 text-muted d-block mx-auto" />
            <p className="mb-0">No inventory records found.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table align-middle bb-admin-table table-hover mb-0">
                <thead>
                  <tr>
                    <th style={{ width: '64px' }}>Image</th>
                    <th>Product & Variant</th>
                    <th>Size / Color</th>
                    <th className="text-center">Total Physical</th>
                    <th className="text-center">Reserved</th>
                    <th className="text-center">Available Stock</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => {
                    const imgUrl = item.productImage ? getImageUrl(item.productImage) : '/images/placeholder.svg';
                    return (
                      <tr key={item._id}>
                        <td>
                          <img
                            src={imgUrl}
                            alt={item.productName}
                            className="rounded object-fit-cover border"
                            width="48"
                            height="56"
                            onError={(e) => { e.target.src = '/images/placeholder.svg'; }}
                          />
                        </td>
                        <td>
                          <span className="fw-semibold text-dark d-block">{item.productName}</span>
                          <span className="text-secondary small font-monospace">
                            Variant SKU: {item.variantSku}
                          </span>
                        </td>
                        <td>
                          {item.size && <span className="badge bg-light text-dark border me-1">{item.size}</span>}
                          {item.color && <span className="badge bg-light text-secondary border">{item.color}</span>}
                          {!item.size && !item.color && <span className="text-secondary small">—</span>}
                        </td>
                        <td className="text-center">
                          <strong className="fs-6 text-dark">{item.stock}</strong>
                        </td>
                        <td className="text-center">
                          <span className="text-secondary">{item.reservedStock}</span>
                        </td>
                        <td className="text-center">
                          <strong className="text-success fs-6">{item.availableStock}</strong>
                        </td>
                        <td className="text-center">
                          <StatusLabel status={item.stock} type="stock" />
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => handleOpenAdjust(item)}
                            style={{ padding: '6px 14px', fontWeight: 600 }}
                          >
                            Adjust Stock
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center p-3 border-top small bg-light">
                <span className="text-secondary">Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} variants)</span>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={pagination.page <= 1}
                    onClick={() => fetchInventory(pagination.page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => fetchInventory(pagination.page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Adjust Stock Quantity
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseAdjust} aria-label="Close" />
              </div>

              <form onSubmit={handleAdjustSubmit}>
                <div className="modal-body p-4">
                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <div className="fw-semibold text-dark">{adjustTarget.productName}</div>
                    <div className="text-secondary small">
                      SKU: {adjustTarget.variantSku} | Current physical stock: <strong className="text-dark">{adjustTarget.stock}</strong> units
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Adjustment Direction</label>
                    <div className="btn-group w-100">
                      <button
                        type="button"
                        className={`btn btn-sm ${adjustType === 'add' ? 'btn-success' : 'btn-outline-secondary'}`}
                        onClick={() => setAdjustType('add')}
                        style={{ height: '42px', fontWeight: 600 }}
                      >
                        <Plus size={16} className="me-1" />
                        Add Stock (+)
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${adjustType === 'reduce' ? 'btn-danger' : 'btn-outline-secondary'}`}
                        onClick={() => setAdjustType('reduce')}
                        style={{ height: '42px', fontWeight: 600 }}
                      >
                        <Minus size={16} className="me-1" />
                        Reduce Stock (-)
                      </button>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Units Quantity *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      className="form-control"
                      value={adjustQuantity}
                      onChange={(e) => setAdjustQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Reason for Adjustment *</label>
                    <select
                      className="form-select"
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                    >
                      <option value="New stock intake">New shipment intake / restock</option>
                      <option value="Entry error correction">Stock audit / entry error correction</option>
                      <option value="Damaged / defective removal">Damaged or defective stock removal</option>
                      <option value="Sample / display use">Sample or promotional display use</option>
                      <option value="Customer return back to stock">Customer return back to stock</option>
                    </select>
                  </div>
                </div>

                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={handleCloseAdjust}>
                    Cancel
                  </button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={adjusting}
                    className="bb-btn-primary px-4"
                  >
                    Confirm Adjustment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Inventory History Modal */}
      {historyOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  Inventory Movement History
                </h5>
                <button type="button" className="btn-close" onClick={() => setHistoryOpen(false)} aria-label="Close" />
              </div>
              <div className="modal-body p-4">
                {historyLoading ? (
                  <div className="py-4 text-center text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading history...
                  </div>
                ) : historyItems.length === 0 ? (
                  <div className="text-center py-4 text-secondary">
                    No stock movements recorded yet.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle bb-admin-table mb-0">
                      <thead>
                        <tr>
                          <th>Date & Time</th>
                          <th>Product & Variant</th>
                          <th className="text-center">Prev</th>
                          <th className="text-center">Change</th>
                          <th className="text-center">New Stock</th>
                          <th>Reason</th>
                          <th>Admin</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyItems.map((h) => {
                          const isPos = h.adjustmentQuantity > 0;
                          return (
                            <tr key={h._id}>
                              <td className="text-secondary small">
                                {new Date(h.createdAt).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}
                              </td>
                              <td>
                                <span className="fw-medium text-dark">{h.productId?.name || 'Product'}</span>
                                <div className="text-secondary small font-monospace">{h.variantId?.sku || ''}</div>
                              </td>
                              <td className="text-center">{h.previousQuantity}</td>
                              <td className="text-center">
                                <span className={`badge ${isPos ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                                  {isPos ? `+${h.adjustmentQuantity}` : h.adjustmentQuantity}
                                </span>
                              </td>
                              <td className="text-center"><strong>{h.resultingQuantity}</strong></td>
                              <td><small className="text-secondary">{h.reason}</small></td>
                              <td><small className="text-dark">{h.adminId?.name || 'Admin'}</small></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer border-top bg-light">
                <button type="button" className="btn btn-secondary" onClick={() => setHistoryOpen(false)}>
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
