import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Phone,
  CheckCircle,
  Truck,
  XCircle,
  Clock,
  PackageCheck,
  AlertTriangle,
  RotateCcw,
  Save,
  MessageSquare,
  ShieldCheck,
  DollarSign
} from 'lucide-react';
import api from '../services/api';
import adminOrderService from '../services/adminOrderService';
import { getImageUrl } from '../utils/imageUtils';
import DispatchOrderModal from './components/DispatchOrderModal';

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned'
};

const NEXT_STATUS_ACTIONS = {
  pending: [{ status: 'confirmed', label: 'Confirm Order', variant: 'success', icon: CheckCircle }],
  confirmed: [{ status: 'processing', label: 'Start Processing', variant: 'primary', icon: Clock }],
  processing: [{ status: 'packed', label: 'Mark as Packed', variant: 'info', icon: PackageCheck }],
  packed: [{ status: 'shipped', label: 'Handover to Courier', variant: 'dark', icon: Truck }],
  shipped: [
    { status: 'delivered', label: 'Mark Delivered', variant: 'success', icon: CheckCircle },
    { status: 'returned', label: 'Mark Returned', variant: 'danger', icon: RotateCcw }
  ],
  delivered: [{ status: 'returned', label: 'Mark Returned', variant: 'danger', icon: RotateCcw }],
  cancelled: [],
  returned: []
};

export default function AdminOrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [adminNoteText, setAdminNoteText] = useState('');
  const [paymentStatusSelected, setPaymentStatusSelected] = useState('unpaid');
  const [paymentNote, setPaymentNote] = useState('');
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);

  // Courier state
  const [courierForm, setCourierForm] = useState({
    provider: '',
    consignmentId: '',
    trackingNumber: '',
    trackingUrl: '',
    shippingCost: 0,
    deliveryStatus: ''
  });

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/orders/${id}`);
      if (res.data?.success) {
        setOrder(res.data.data);
        setPaymentStatusSelected(res.data.data.paymentStatus);
        if (res.data.data.courier) {
          setCourierForm({
            provider: res.data.data.courier.provider || '',
            consignmentId: res.data.data.courier.consignmentId || '',
            trackingNumber: res.data.data.courier.trackingNumber || '',
            trackingUrl: res.data.data.courier.trackingUrl || '',
            shippingCost: (res.data.data.courier.shippingCost || 0) / 100,
            deliveryStatus: res.data.data.courier.deliveryStatus || ''
          });
        }
      } else {
        setError('Order not found');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleUpdateStatus = async (newStatus, customNote = '', restockReturned = false) => {
    if (newStatus === 'cancelled' && !window.confirm('Are you sure you want to cancel this order? Reserved stock will be automatically released back to inventory.')) {
      return;
    }
    if (newStatus === 'returned' && window.confirm('Return items back to available stock? (Click Cancel if items are damaged and should not increase stock)')) {
      restockReturned = true;
    }

    setActionLoading(true);
    try {
      const res = await adminOrderService.updateOrderStatus(id, {
        status: newStatus,
        note: customNote,
        restockReturned
      });
      if (res?.success) {
        setOrder(res.data);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdatePayment = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await adminOrderService.updatePaymentStatus(id, {
        paymentStatus: paymentStatusSelected,
        note: paymentNote
      });
      if (res?.success) {
        setOrder(res.data);
        setPaymentNote('');
        alert('Payment status updated successfully');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update payment');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddAdminNote = async (e) => {
    e.preventDefault();
    if (!adminNoteText.trim()) return;

    setActionLoading(true);
    try {
      const res = await adminOrderService.addAdminNote(id, adminNoteText.trim());
      if (res?.success) {
        setOrder((prev) => ({ ...prev, adminNotes: res.data }));
        setAdminNoteText('');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save admin note');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateCourier = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await adminOrderService.updateCourierDetails(id, {
        ...courierForm,
        shippingCost: Math.round(Number(courierForm.shippingCost || 0) * 100)
      });
      if (res?.success) {
        setOrder(res.data);
        alert('Courier information updated successfully.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update courier details');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bb-admin-page text-center py-5 text-secondary">
        <div className="spinner-border spinner-border-sm me-2" role="status"></div>
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="bb-admin-page">
        <div className="alert alert-danger">{error || 'Order not found'}</div>
        <Link to="/admin/orders" className="btn btn-outline-secondary">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const allowedNextActions = NEXT_STATUS_ACTIONS[order.orderStatus] || [];
  const canCancel = ['pending', 'confirmed', 'processing', 'packed'].includes(order.orderStatus);

  return (
    <div className="bb-admin-page">
      {/* Top Bar */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div className="d-flex align-items-center gap-3">
          <Link to="/admin/orders" className="btn btn-outline-secondary d-flex align-items-center justify-content-center" style={{ width: '44px', height: '44px' }}>
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="h3 fw-bold mb-0" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              Order #{order.orderNumber}
            </h1>
            <span className="text-secondary small">
              Date: {new Date(order.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="d-flex flex-wrap gap-2">
          <a
            href={`tel:${order.customerPhone}`}
            className="btn btn-outline-primary d-flex align-items-center gap-2"
            style={{ height: '44px', fontWeight: 600 }}
          >
            <Phone size={18} /> Call Customer
          </a>
          <a
            href={`/api/v1/admin/orders/${order._id}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            style={{ height: '44px', fontWeight: 600 }}
          >
            <Printer size={18} /> Print Invoice / Memo
          </a>

          {!['cancelled', 'returned', 'shipped', 'delivered'].includes(order.orderStatus) && !order.courier?.consignmentId && (
            <button
              type="button"
              className="btn btn-burgundy text-white d-flex align-items-center gap-2"
              style={{ height: '44px', fontWeight: 600, backgroundColor: 'var(--brand-primary, #650D23)' }}
              onClick={() => setIsDispatchModalOpen(true)}
            >
              <Truck size={18} /> Send to Courier
            </button>
          )}

          {/* Contextual Status Next Actions */}
          {allowedNextActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.status}
                type="button"
                className={`btn btn-${act.variant} d-flex align-items-center gap-2`}
                style={{ height: '44px', fontWeight: 600 }}
                disabled={actionLoading}
                onClick={() => handleUpdateStatus(act.status)}
              >
                <Icon size={18} /> {act.label}
              </button>
            );
          })}

          {canCancel && (
            <button
              type="button"
              className="btn btn-outline-danger d-flex align-items-center gap-2"
              style={{ height: '44px', fontWeight: 600 }}
              disabled={actionLoading}
              onClick={() => handleUpdateStatus('cancelled', 'Order cancelled by Admin')}
            >
              <XCircle size={18} /> Cancel Order
            </button>
          )}
        </div>
      </div>

      <div className="row g-4">
        {/* Left Column: Order Items & Customer Details */}
        <div className="col-12 col-lg-8">
          {/* Customer & Delivery Card */}
          <div className="bb-admin-card p-4 mb-4">
            <h2 className="h5 fw-bold border-bottom pb-3 mb-3" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              Customer & Delivery Details
            </h2>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <span className="text-secondary small d-block">Customer Name:</span>
                <strong className="fs-6 text-dark">{order.customerName}</strong>
              </div>
              <div className="col-12 col-md-6">
                <span className="text-secondary small d-block">Phone Number:</span>
                <strong className="text-dark">{order.customerPhone}</strong>
                {order.alternativePhone && (
                  <span className="text-secondary small ms-2">(Alt: {order.alternativePhone})</span>
                )}
              </div>
              <div className="col-12">
                <span className="text-secondary small d-block">Full Delivery Address:</span>
                <div className="text-dark fw-medium mt-1">
                  {order.deliveryAddress?.fullAddress}
                  {order.deliveryAddress?.thana ? `, ${order.deliveryAddress.thana}` : ''}
                  {order.deliveryAddress?.district ? `, ${order.deliveryAddress.district}` : ''}
                  {order.deliveryAddress?.division ? `, ${order.deliveryAddress.division}` : ''}
                </div>
              </div>
              <div className="col-12 col-md-6">
                <span className="text-secondary small d-block">Delivery Zone:</span>
                <span className="bb-status-badge status-info mt-1">
                  {order.deliveryZone?.name || 'Standard'} (Charge: ৳{((order.deliveryCharge || 0) / 100).toFixed(2)})
                </span>
              </div>
              {order.customerNote && (
                <div className="col-12">
                  <div className="p-3 bg-light rounded-3 small border">
                    <strong className="text-dark">Customer Instruction:</strong> {order.customerNote}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Ordered Products Table */}
          <div className="bb-admin-card overflow-hidden mb-4">
            <div className="p-3 bg-light border-bottom fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              Ordered Items ({order.items?.length || 0} items)
            </div>
            <div className="table-responsive">
              <table className="table align-middle mb-0 bb-admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Size / Color</th>
                    <th className="text-end">Unit Price</th>
                    <th className="text-center">Qty</th>
                    <th className="text-end">Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items?.map((item, idx) => {
                    const imgUrl = getImageUrl(item.image);
                    return (
                      <tr key={idx}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <img
                              src={imgUrl}
                              alt={item.title}
                              className="rounded border"
                              style={{ width: '48px', height: '48px', objectFit: 'cover' }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/images/product-placeholder.svg';
                              }}
                            />
                            <div>
                              <div className="fw-semibold text-dark">{item.title}</div>
                              <div className="text-secondary small">SKU: {item.sku}</div>
                            </div>
                          </div>
                        </td>
                        <td className="small">
                          {item.size && <span className="badge bg-light text-dark border me-1">{item.size}</span>}
                          {item.color && <span className="badge bg-light text-dark border">{item.color}</span>}
                        </td>
                        <td className="text-end text-dark">৳{((item.unitPrice || 0) / 100).toFixed(2)}</td>
                        <td className="text-center fw-bold">{item.quantity}</td>
                        <td className="text-end fw-bold" style={{ color: 'var(--admin-primary, #650D23)' }}>
                          ৳{((item.totalPrice || 0) / 100).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Financial Summary */}
            <div className="p-4 bg-light border-top">
              <div className="d-flex flex-column align-items-end">
                <div className="d-flex justify-content-between gap-4 mb-2" style={{ minWidth: '260px' }}>
                  <span className="text-secondary">Subtotal:</span>
                  <span className="fw-semibold text-dark">৳{((order.subtotal || 0) / 100).toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between gap-4 mb-2" style={{ minWidth: '260px' }}>
                  <span className="text-secondary">Delivery Charge:</span>
                  <span className="fw-semibold text-dark">৳{((order.deliveryCharge || 0) / 100).toFixed(2)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="d-flex justify-content-between gap-4 mb-2 text-danger" style={{ minWidth: '260px' }}>
                    <span>Discount:</span>
                    <span className="fw-semibold">-৳{((order.discount || 0) / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between gap-4 fw-bold fs-5 border-top pt-2 mt-1" style={{ minWidth: '260px', color: 'var(--admin-primary, #650D23)' }}>
                  <span>Grand Total (COD):</span>
                  <span>৳{((order.totalAmount || 0) / 100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status Timeline History */}
          <div className="bb-admin-card p-4">
            <h2 className="h5 fw-bold border-bottom pb-3 mb-3" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              Status History Timeline
            </h2>
            <div className="timeline ps-3 border-start">
              {order.statusHistory?.map((h, i) => (
                <div key={i} className="mb-3 position-relative">
                  <div className="fw-semibold small" style={{ color: 'var(--admin-primary, #650D23)' }}>
                    {STATUS_LABELS[h.status] || h.status}
                  </div>
                  <div className="text-secondary small">
                    {new Date(h.changedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })} {h.note ? `— ${h.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Actions, Payment & Admin Notes */}
        <div className="col-12 col-lg-4">
          {/* Order Status Card */}
          <div className="bb-admin-card p-4 mb-4 text-center">
            <span className="text-secondary small text-uppercase fw-bold d-block mb-2">Current Status</span>
            <span className={`bb-status-badge status-${order.orderStatus === 'delivered' ? 'delivered' : order.orderStatus === 'shipped' ? 'shipped' : order.orderStatus === 'cancelled' ? 'cancelled' : 'processing'} fs-6 py-2 px-3 d-inline-block`}>
              {STATUS_LABELS[order.orderStatus] || order.orderStatus}
            </span>
          </div>

          {/* Courier Details Management */}
          <div className="bb-admin-card p-4 mb-4">
            <h3 className="h6 fw-bold mb-3 border-bottom pb-2 d-flex align-items-center gap-2" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              <Truck size={18} style={{ color: 'var(--admin-primary, #650D23)' }} /> Courier & Tracking
            </h3>
            <form onSubmit={handleUpdateCourier}>
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Courier Provider</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Steadfast / RedX / Pathao"
                  value={courierForm.provider}
                  onChange={(e) => setCourierForm({ ...courierForm, provider: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Consignment ID</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. CID123456"
                  value={courierForm.consignmentId}
                  onChange={(e) => setCourierForm({ ...courierForm, consignmentId: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Tracking Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. TRK987654"
                  value={courierForm.trackingNumber}
                  onChange={(e) => setCourierForm({ ...courierForm, trackingNumber: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Shipping Cost (৳)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  placeholder="60"
                  value={courierForm.shippingCost}
                  onChange={(e) => setCourierForm({ ...courierForm, shippingCost: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Tracking URL</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="https://..."
                  value={courierForm.trackingUrl}
                  onChange={(e) => setCourierForm({ ...courierForm, trackingUrl: e.target.value })}
                />
              </div>
              <button
                type="submit"
                className="btn btn-secondary w-100 fw-bold"
                style={{ height: '46px' }}
                disabled={actionLoading}
              >
                Save Courier Info
              </button>
            </form>
          </div>

          {/* Payment Status Manager */}
          <div className="bb-admin-card p-4 mb-4">
            <h3 className="h6 fw-bold mb-3 border-bottom pb-2" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              Payment Control
            </h3>
            <form onSubmit={handleUpdatePayment}>
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Payment Status</label>
                <select
                  className="form-select"
                  value={paymentStatusSelected}
                  onChange={(e) => setPaymentStatusSelected(e.target.value)}
                >
                  <option value="unpaid">Unpaid (COD Pending)</option>
                  <option value="paid">Paid</option>
                  <option value="partially_paid">Partially Paid</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-1">Note (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Cash received by delivery agent"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="bb-btn-primary w-100"
                style={{ height: '46px' }}
                disabled={actionLoading}
              >
                Update Payment
              </button>
            </form>
          </div>

          {/* Internal Administrator Notes (Private) */}
          <div className="bb-admin-card p-4">
            <h3 className="h6 fw-bold mb-3 border-bottom pb-2 d-flex align-items-center gap-2" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
              <ShieldCheck size={18} style={{ color: 'var(--admin-primary, #650D23)' }} /> Internal Private Notes
            </h3>

            <div className="mb-3 overflow-auto" style={{ maxHeight: '200px' }}>
              {order.adminNotes?.length === 0 ? (
                <div className="text-secondary small py-2">No internal notes recorded.</div>
              ) : (
                order.adminNotes?.map((n, i) => (
                  <div key={i} className="p-2 mb-2 bg-light rounded-3 small border">
                    <div className="text-dark">{n.note}</div>
                    <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                      {new Date(n.createdAt).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })} ({n.author || 'Admin'})
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddAdminNote}>
              <div className="mb-3">
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Enter private administrative note..."
                  value={adminNoteText}
                  onChange={(e) => setAdminNoteText(e.target.value)}
                ></textarea>
              </div>
              <button
                type="submit"
                className="btn btn-dark w-100 fw-bold"
                style={{ height: '44px' }}
                disabled={actionLoading || !adminNoteText.trim()}
              >
                Add Note
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Dispatch Order Modal */}
      <DispatchOrderModal
        isOpen={isDispatchModalOpen}
        onClose={() => setIsDispatchModalOpen(false)}
        order={order}
        onDispatched={() => fetchOrder()}
      />
    </div>
  );
}
