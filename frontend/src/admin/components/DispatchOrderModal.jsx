import React, { useState, useEffect } from 'react';
import {
  X,
  Truck,
  Package,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Send,
  MapPin,
  Phone,
  User,
  DollarSign
} from 'lucide-react';
import adminCourierService from '../../services/adminCourierService';

export default function DispatchOrderModal({ isOpen, onClose, order, isBulk = false, orderIds = [], onDispatched }) {
  const [integrations, setIntegrations] = useState([]);
  const [selectedIntegrationId, setSelectedIntegrationId] = useState('');
  const [weight, setWeight] = useState('0.5');
  const [codAmount, setCodAmount] = useState('0');
  const [specialInstruction, setSpecialInstruction] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [manualConsignment, setManualConsignment] = useState('');

  // Pathao specific options
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [storesList, setStoresList] = useState([]);
  const [itemType, setItemType] = useState('2'); // 2 = Parcel
  const [deliveryType, setDeliveryType] = useState('48'); // 48 = Normal

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadIntegrations();
      if (!isBulk && order) {
        setRecipientName(order.customerName || '');
        setRecipientPhone(order.customerPhone || '');
        setRecipientAddress(order.deliveryAddress?.fullAddress || '');
        setCodAmount(String(order.outstandingAmount || order.totalAmount || 0));
        setSpecialInstruction(order.customerNote || '');
      }
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, order]);

  const loadIntegrations = async () => {
    try {
      const res = await adminCourierService.getIntegrations();
      if (res.success) {
        const active = (res.data || []).filter(i => i.isActive);
        setIntegrations(active);
        const defaultOne = active.find(i => i.isDefault) || active[0];
        if (defaultOne) {
          handleSelectIntegration(defaultOne);
        }
      }
    } catch (err) {
      console.error('Failed to load courier accounts:', err);
    }
  };

  const handleSelectIntegration = (integration) => {
    setSelectedIntegrationId(integration._id);
    if (integration.settings?.defaultStoreId) {
      setSelectedStoreId(integration.settings.defaultStoreId);
    }
    if (integration.metadata?.stores) {
      setStoresList(integration.metadata.stores);
    } else {
      setStoresList([]);
    }
  };

  const selectedIntegration = integrations.find(i => i._id === selectedIntegrationId);

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!selectedIntegrationId) {
      setErrorMsg('Please select a courier account.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isBulk) {
        // Bulk Dispatch
        const payload = {
          orderIds,
          courierIntegrationId: selectedIntegrationId,
          commonOptions: {
            weight: Number(weight),
            specialInstruction,
            storeId: selectedStoreId,
            itemType: Number(itemType),
            deliveryType: Number(deliveryType)
          }
        };

        const res = await adminCourierService.bulkDispatch(payload);
        if (res.success) {
          setSuccessMsg(
            `Bulk dispatch complete: ${res.data.successful.length} successful, ${res.data.failed.length} failed, ${res.data.skipped.length} skipped.`
          );
          setTimeout(() => {
            onDispatched && onDispatched();
            onClose();
          }, 1500);
        }
      } else {
        // Single Dispatch
        const payload = {
          orderId: order._id,
          courierIntegrationId: selectedIntegrationId,
          specificOptions: {
            weight: Number(weight),
            codAmount: Number(codAmount),
            specialInstruction,
            recipientName,
            recipientPhone,
            recipientAddress,
            consignmentId: manualConsignment,
            trackingCode: manualConsignment,
            storeId: selectedStoreId,
            itemType: Number(itemType),
            deliveryType: Number(deliveryType)
          }
        };

        const res = await adminCourierService.dispatchOrder(payload);
        if (res.success) {
          setSuccessMsg(res.message || 'Order dispatched successfully!');
          setTimeout(() => {
            onDispatched && onDispatched(res.shipment);
            onClose();
          }, 1200);
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Dispatch failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show d-block"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 1055 }}
      tabIndex="-1"
    >
      <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px', overflow: 'hidden' }}>
          {/* Header */}
          <div
            className="modal-header text-white px-4 py-3"
            style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
          >
            <div className="d-flex align-items-center gap-2">
              <Truck size={22} className="text-warning" />
              <h5 className="modal-title fw-bold mb-0">
                {isBulk ? `Bulk Dispatch (${orderIds.length} Orders)` : `Dispatch Order #${order?.orderNumber}`}
              </h5>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
              disabled={loading}
              aria-label="Close"
            />
          </div>

          {/* Body */}
          <div className="modal-body p-4" style={{ backgroundColor: '#FAF8F5' }}>
            {errorMsg && (
              <div className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-3 border-0 shadow-sm">
                <AlertCircle size={18} className="text-danger flex-shrink-0" />
                <span className="small">{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="alert alert-success d-flex align-items-center gap-2 py-2 px-3 mb-3 border-0 shadow-sm">
                <CheckCircle size={18} className="text-success flex-shrink-0" />
                <span className="small">{successMsg}</span>
              </div>
            )}

            {integrations.length === 0 ? (
              <div className="text-center py-4">
                <AlertCircle size={36} className="text-warning mb-2" />
                <h6 className="fw-bold">No Active Courier Connected</h6>
                <p className="text-muted small">Please connect a courier provider from Courier Management first.</p>
              </div>
            ) : (
              <form onSubmit={handleDispatch}>
                {/* 1. Select Courier Account */}
                <div className="mb-3">
                  <label className="form-label small fw-bold text-dark">Select Courier Account *</label>
                  <select
                    className="form-select"
                    value={selectedIntegrationId}
                    onChange={e => {
                      const found = integrations.find(i => i._id === e.target.value);
                      if (found) handleSelectIntegration(found);
                    }}
                    required
                  >
                    {integrations.map(acc => (
                      <option key={acc._id} value={acc._id}>
                        {acc.accountName} ({acc.provider.toUpperCase()}) {acc.isDefault ? '★ [Default]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {!isBulk && order && (
                  <div className="p-3 bg-white rounded border mb-3 shadow-sm">
                    <h6 className="small fw-bold text-uppercase text-muted mb-2 border-bottom pb-1">
                      Customer & Delivery Details
                    </h6>
                    <div className="row g-2 small">
                      <div className="col-12 col-md-6">
                        <label className="text-muted mb-1 d-flex align-items-center gap-1">
                          <User size={14} /> Recipient Name
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={recipientName}
                          onChange={e => setRecipientName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="text-muted mb-1 d-flex align-items-center gap-1">
                          <Phone size={14} /> Recipient Phone
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={recipientPhone}
                          onChange={e => setRecipientPhone(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-12">
                        <label className="text-muted mb-1 d-flex align-items-center gap-1">
                          <MapPin size={14} /> Full Delivery Address
                        </label>
                        <textarea
                          className="form-control form-control-sm"
                          rows="2"
                          value={recipientAddress}
                          onChange={e => setRecipientAddress(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="text-muted mb-1 d-flex align-items-center gap-1">
                          <DollarSign size={14} /> Outstanding COD Amount (৳)
                        </label>
                        <input
                          type="number"
                          className="form-control form-control-sm fw-bold text-danger"
                          value={codAmount}
                          onChange={e => setCodAmount(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="text-muted mb-1 d-flex align-items-center gap-1">
                          <Package size={14} /> Parcel Weight (kg)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          className="form-control form-control-sm"
                          value={weight}
                          onChange={e => setWeight(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Provider specific options */}
                {selectedIntegration?.provider === 'pathao' && (
                  <div className="p-3 bg-white rounded border mb-3 shadow-sm">
                    <h6 className="small fw-bold text-uppercase text-muted mb-2 border-bottom pb-1">
                      Pathao Dispatch Options
                    </h6>
                    <div className="row g-2">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-bold">Pickup Store *</label>
                        <select
                          className="form-select form-select-sm"
                          value={selectedStoreId}
                          onChange={e => setSelectedStoreId(e.target.value)}
                          required
                        >
                          <option value="">-- Select Store --</option>
                          {storesList.map(st => (
                            <option key={st.store_id} value={st.store_id}>
                              {st.store_name} ({st.store_address || 'Main'})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-bold">Delivery Type</label>
                        <select
                          className="form-select form-select-sm"
                          value={deliveryType}
                          onChange={e => setDeliveryType(e.target.value)}
                        >
                          <option value="48">Standard Delivery (48 hrs)</option>
                          <option value="12">On-Demand Delivery (12 hrs)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Manual Courier Consignment entry */}
                {!selectedIntegration?.providerDetails?.isDirectApiSupported && !isBulk && (
                  <div className="p-3 bg-white rounded border mb-3 shadow-sm">
                    <label className="form-label small fw-bold text-dark">
                      Consignment / Waybill / Tracking Code (Optional)
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. CN-104928"
                      value={manualConsignment}
                      onChange={e => setManualConsignment(e.target.value)}
                    />
                    <div className="form-text small" style={{ fontSize: '11px' }}>
                      If provided, customers can track with this consignment number.
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label small fw-bold text-dark">Special Instructions / Handling Note</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="e.g. Call before delivery, handle with care"
                    value={specialInstruction}
                    onChange={e => setSpecialInstruction(e.target.value)}
                  />
                </div>

                {/* Footer buttons */}
                <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={onClose}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-burgundy btn-sm px-4 fw-bold text-white d-flex align-items-center gap-2"
                    disabled={loading || Boolean(successMsg)}
                    style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
                  >
                    {loading ? <RefreshCw size={15} className="spin" /> : <Send size={15} />}
                    {loading ? 'Dispatching...' : isBulk ? 'Confirm Bulk Booking' : 'Confirm & Dispatch'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
