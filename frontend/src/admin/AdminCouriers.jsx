import React, { useState, useEffect } from 'react';
import {
  Truck,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
  DollarSign,
  PackageCheck,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Settings,
  Activity,
  Layers,
  Power,
  PowerOff,
  Filter,
  Search,
  Calendar,
  Zap,
  ChevronRight,
  ChevronLeft,
  FileText
} from 'lucide-react';
import adminCourierService from '../services/adminCourierService';
import adminAccountingService from '../services/adminAccountingService';
import AddCourierModal from './components/AddCourierModal';
import StatusBadge from './components/StatusBadge';

export default function AdminCouriers() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [integrations, setIntegrations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [shipmentsPagination, setShipmentsPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [activityLogs, setActivityLogs] = useState([]);
  const [logsPagination, setLogsPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [codSettlements, setCodSettlements] = useState([]);

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [testingId, setTestingId] = useState(null);
  const [alertFeedback, setAlertFeedback] = useState(null);

  // Shipments filters
  const [shipmentFilterStatus, setShipmentFilterStatus] = useState('all');
  const [shipmentFilterProvider, setShipmentFilterProvider] = useState('all');
  const [shipmentSearch, setShipmentSearch] = useState('');

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsRes, intRes] = await Promise.all([
        adminCourierService.getStats(),
        adminCourierService.getIntegrations()
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (intRes.success) setIntegrations(intRes.data);
    } catch (err) {
      console.error('Failed to load courier overview:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadShipments = async (page = 1) => {
    try {
      const params = {
        page,
        limit: 15,
        status: shipmentFilterStatus !== 'all' ? shipmentFilterStatus : undefined,
        provider: shipmentFilterProvider !== 'all' ? shipmentFilterProvider : undefined,
        search: shipmentSearch.trim() || undefined
      };
      const res = await adminCourierService.getShipments(params);
      if (res.success) {
        setShipments(res.data.shipments);
        setShipmentsPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Failed to load shipments:', err);
    }
  };

  const loadLogs = async (page = 1) => {
    try {
      const res = await adminCourierService.getActivityLogs({ page, limit: 20 });
      if (res.success) {
        setActivityLogs(res.data.logs);
        setLogsPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
  };

  const loadSettlements = async () => {
    try {
      const res = await adminAccountingService.getCODSettlements();
      if (res.success) setCodSettlements(res.data || []);
    } catch (err) {
      console.error('Failed to load COD settlements:', err);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (activeTab === 'shipments') loadShipments(1);
    if (activeTab === 'logs') loadLogs(1);
    if (activeTab === 'settlements') loadSettlements();
  }, [activeTab]);

  const handleTestConnection = async (id) => {
    setTestingId(id);
    setAlertFeedback(null);
    try {
      const res = await adminCourierService.testSavedIntegration(id);
      setAlertFeedback({
        type: res.success ? 'success' : 'danger',
        message: res.message || (res.success ? 'Connection verified!' : 'Connection failed.')
      });
      loadAllData();
    } catch (err) {
      setAlertFeedback({
        type: 'danger',
        message: err.response?.data?.message || err.message || 'Connection test failed.'
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleToggleActive = async (acc) => {
    try {
      await adminCourierService.updateIntegration(acc._id, { isActive: !acc.isActive });
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleSetDefault = async (acc) => {
    try {
      await adminCourierService.updateIntegration(acc._id, { isDefault: true });
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleDisconnect = async (id) => {
    if (!window.confirm('Are you sure you want to disconnect this courier account? Historical shipments will be preserved.')) {
      return;
    }
    try {
      await adminCourierService.disconnectIntegration(id);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleSyncShipment = async (id) => {
    setSyncingId(id);
    try {
      const res = await adminCourierService.syncShipment(id);
      if (res.success) {
        loadShipments(shipmentsPagination.page);
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSyncingId(null);
    }
  };

  const formatBDT = (amount) => '৳' + Number(amount || 0).toLocaleString('en-US');

  return (
    <div className="bb-admin-page">
      {/* Top Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Courier Management
          </h1>
          <p className="text-muted small mb-0">
            Dynamic Multi-Courier Hub — Configure accounts, dispatch parcels, and monitor COD cashflow.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 shadow-sm"
            onClick={loadAllData}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-burgundy btn-sm d-flex align-items-center gap-2 shadow-sm text-white px-3"
            onClick={() => setModalOpen(true)}
            style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
          >
            <Plus size={16} />
            <span className="fw-bold">Add Courier</span>
          </button>
        </div>
      </div>

      {alertFeedback && (
        <div className={`alert alert-${alertFeedback.type} py-2 px-3 small mb-3 border-0 shadow-sm d-flex justify-content-between align-items-center`}>
          <span>{alertFeedback.message}</span>
          <button type="button" className="btn-close btn-sm" onClick={() => setAlertFeedback(null)} />
        </div>
      )}

      {/* Navigation Tabs */}
      <ul className="nav nav-pills mb-4 gap-2 border-bottom pb-3">
        {[
          { key: 'overview', label: 'Overview', icon: Layers },
          { key: 'connected', label: `Connected Couriers (${integrations.length})`, icon: Truck },
          { key: 'shipments', label: 'Shipments', icon: PackageCheck },
          { key: 'settlements', label: 'COD Settlements', icon: DollarSign },
          { key: 'logs', label: 'Activity Logs', icon: Activity }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <li className="nav-item" key={tab.key}>
              <button
                type="button"
                className={`nav-link btn-sm d-flex align-items-center gap-2 fw-bold ${
                  isActive ? 'bg-primary text-white shadow-sm' : 'bg-white text-dark border'
                }`}
                style={isActive ? { backgroundColor: 'var(--brand-primary, #650D23)' } : {}}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            </li>
          );
        })}
      </ul>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div>
          {/* Stats Grid */}
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-6 col-lg-3">
              <div className="card shadow-sm border-0 h-100 p-3" style={{ borderLeft: '4px solid #2563EB' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <span className="text-muted small fw-bold text-uppercase">Active Couriers</span>
                    <h3 className="fw-bold my-1 text-primary">{stats?.activeAccounts || 0}</h3>
                    <small className="text-muted">Total {stats?.totalAccounts || 0} configured</small>
                  </div>
                  <div className="p-3 rounded-circle bg-primary-subtle text-primary">
                    <Truck size={24} />
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="card shadow-sm border-0 h-100 p-3" style={{ borderLeft: '4px solid #C2410C' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <span className="text-muted small fw-bold text-uppercase">Pending Dispatch</span>
                    <h3 className="fw-bold my-1 text-warning" style={{ color: '#C2410C' }}>
                      {stats?.pendingDispatch || 0}
                    </h3>
                    <small className="text-muted">Confirmed orders awaiting booking</small>
                  </div>
                  <div className="p-3 rounded-circle bg-warning-subtle text-warning">
                    <Clock size={24} />
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="card shadow-sm border-0 h-100 p-3" style={{ borderLeft: '4px solid #7C3AED' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <span className="text-muted small fw-bold text-uppercase">In Transit</span>
                    <h3 className="fw-bold my-1" style={{ color: '#7C3AED' }}>
                      {stats?.inTransitShipments || 0}
                    </h3>
                    <small className="text-muted">Parcels on the road</small>
                  </div>
                  <div className="p-3 rounded-circle" style={{ backgroundColor: '#F3ECFF', color: '#7C3AED' }}>
                    <PackageCheck size={24} />
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="card shadow-sm border-0 h-100 p-3" style={{ borderLeft: '4px solid #15803D' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <span className="text-muted small fw-bold text-uppercase">COD Receivables</span>
                    <h3 className="fw-bold my-1 text-success">
                      {formatBDT(stats?.codReceivables || 0)}
                    </h3>
                    <small className="text-muted">Delivered, awaiting courier payout</small>
                  </div>
                  <div className="p-3 rounded-circle bg-success-subtle text-success">
                    <DollarSign size={24} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Connected Couriers Quick Summary */}
          <div className="card shadow-sm border-0 mb-4">
            <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0 text-dark">Configured Courier Accounts</h5>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => setActiveTab('connected')}
              >
                Manage All
              </button>
            </div>
            <div className="card-body p-0">
              {integrations.length === 0 ? (
                <div className="text-center py-5">
                  <Truck size={48} className="text-muted mb-2" />
                  <h6 className="fw-bold">No Courier Connected Yet</h6>
                  <p className="text-muted small mb-3">
                    Connect Pathao, Steadfast, REDX or custom delivery services to begin dispatching orders.
                  </p>
                  <button
                    type="button"
                    className="btn btn-burgundy btn-sm text-white px-3"
                    onClick={() => setModalOpen(true)}
                    style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
                  >
                    Add Your First Courier
                  </button>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light small text-uppercase text-muted">
                      <tr>
                        <th>Provider</th>
                        <th>Account Name</th>
                        <th>Environment</th>
                        <th>Status</th>
                        <th>Shipments</th>
                        <th>Default</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {integrations.map(acc => (
                        <tr key={acc._id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <span className="fw-bold">{acc.providerDetails?.name || acc.provider.toUpperCase()}</span>
                              {acc.providerDetails?.isDirectApiSupported ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle" style={{ fontSize: '10px' }}>
                                  Direct API
                                </span>
                              ) : (
                                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle" style={{ fontSize: '10px' }}>
                                  Manual
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="fw-bold text-dark">{acc.accountName}</td>
                          <td>
                            <span className="badge bg-light text-dark border">
                              {acc.environment || 'production'}
                            </span>
                          </td>
                          <td>
                            {acc.connectionStatus === 'connected' ? (
                              <span className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1">
                                <CheckCircle size={12} /> Connected
                              </span>
                            ) : acc.connectionStatus === 'failed' ? (
                              <span className="badge bg-danger-subtle text-danger border border-danger-subtle d-inline-flex align-items-center gap-1">
                                <AlertCircle size={12} /> Failed
                              </span>
                            ) : (
                              <span className="badge bg-secondary-subtle text-secondary border">
                                Disconnected
                              </span>
                            )}
                          </td>
                          <td className="fw-bold">{acc.shipmentCount || 0}</td>
                          <td>
                            {acc.isDefault ? (
                              <span className="badge bg-primary text-white">Default</span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
                                onClick={() => handleSetDefault(acc)}
                              >
                                Set default
                              </button>
                            )}
                          </td>
                          <td className="text-end">
                            <div className="d-flex justify-content-end gap-1">
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm py-1 px-2"
                                title="Test Connection"
                                onClick={() => handleTestConnection(acc._id)}
                                disabled={testingId === acc._id}
                              >
                                <RefreshCw size={13} className={testingId === acc._id ? 'spin' : ''} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONNECTED COURIERS */}
      {activeTab === 'connected' && (
        <div className="row g-3">
          {integrations.length === 0 ? (
            <div className="col-12 text-center py-5 bg-white rounded border">
              <Truck size={48} className="text-muted mb-2" />
              <h5 className="fw-bold">No Courier Accounts Connected</h5>
              <p className="text-muted small mb-3">Add and configure merchant credentials to connect your accounts.</p>
              <button
                type="button"
                className="btn btn-burgundy text-white btn-sm px-4"
                onClick={() => setModalOpen(true)}
                style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
              >
                Add Courier
              </button>
            </div>
          ) : (
            integrations.map(acc => (
              <div key={acc._id} className="col-12 col-md-6 col-lg-4">
                <div className="card shadow-sm border-0 h-100" style={{ borderRadius: '12px' }}>
                  <div className="card-header bg-white py-3 d-flex justify-content-between align-items-start border-bottom">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <h6 className="fw-bold mb-0 text-dark">{acc.accountName}</h6>
                        {acc.isDefault && (
                          <span className="badge bg-primary text-white" style={{ fontSize: '10px' }}>
                            Default
                          </span>
                        )}
                      </div>
                      <span className="badge bg-light text-secondary border small">
                        {acc.providerDetails?.name || acc.provider.toUpperCase()}
                      </span>
                    </div>

                    <div>
                      {acc.isActive ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1">
                          <CheckCircle size={11} /> Active
                        </span>
                      ) : (
                        <span className="badge bg-secondary-subtle text-secondary border">
                          Disabled
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="card-body p-3 small">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Environment:</span>
                      <span className="fw-bold text-dark text-capitalize">{acc.environment || 'production'}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Connection Status:</span>
                      <span className={`fw-bold ${acc.connectionStatus === 'connected' ? 'text-success' : 'text-danger'}`}>
                        {acc.connectionStatus}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Total Shipments:</span>
                      <span className="fw-bold text-dark">{acc.shipmentCount || 0}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Last Verified:</span>
                      <span className="text-muted">
                        {acc.lastConnectionTestAt ? new Date(acc.lastConnectionTestAt).toLocaleDateString() : 'Never'}
                      </span>
                    </div>
                    {acc.lastConnectionError && (
                      <div className="alert alert-danger py-1 px-2 small mb-2 border-0">
                        {acc.lastConnectionError}
                      </div>
                    )}
                  </div>

                  <div className="card-footer bg-light py-2 px-3 d-flex justify-content-between align-items-center border-top">
                    <div className="d-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm py-1 px-2"
                        title="Test Connection"
                        onClick={() => handleTestConnection(acc._id)}
                        disabled={testingId === acc._id}
                      >
                        <RefreshCw size={13} className={testingId === acc._id ? 'spin' : ''} />
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm py-1 px-2 ${acc.isActive ? 'btn-outline-warning' : 'btn-outline-success'}`}
                        title={acc.isActive ? 'Disable Account' : 'Enable Account'}
                        onClick={() => handleToggleActive(acc)}
                      >
                        {acc.isActive ? <PowerOff size={13} /> : <Power size={13} />}
                      </button>
                    </div>

                    <div className="d-flex gap-2 align-items-center">
                      {!acc.isDefault && (
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-decoration-none"
                          onClick={() => handleSetDefault(acc)}
                        >
                          Make Default
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-link text-danger btn-sm p-0 text-decoration-none"
                        onClick={() => handleDisconnect(acc._id)}
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: SHIPMENTS */}
      {activeTab === 'shipments' && (
        <div className="card shadow-sm border-0">
          <div className="card-header bg-white py-3">
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md-4">
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-white">
                    <Search size={14} className="text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search Order #, Consignment ID, Recipient..."
                    value={shipmentSearch}
                    onChange={e => setShipmentSearch(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && loadShipments(1)}
                  />
                </div>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={shipmentFilterStatus}
                  onChange={e => setShipmentFilterStatus(e.target.value)}
                >
                  <option value="all">All Delivery Statuses</option>
                  <option value="dispatched">Dispatched</option>
                  <option value="in_transit">In Transit</option>
                  <option value="delivered">Delivered</option>
                  <option value="partially_delivered">Partially Delivered</option>
                  <option value="returned">Returned</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={shipmentFilterProvider}
                  onChange={e => setShipmentFilterProvider(e.target.value)}
                >
                  <option value="all">All Couriers</option>
                  <option value="pathao">Pathao</option>
                  <option value="steadfast">Steadfast</option>
                  <option value="redx">REDX</option>
                  <option value="ecourier">eCourier</option>
                  <option value="paperfly">Paperfly</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div className="col-12 col-md-2 text-md-end">
                <button
                  type="button"
                  className="btn btn-primary btn-sm w-100"
                  onClick={() => loadShipments(1)}
                >
                  Apply Filter
                </button>
              </div>
            </div>
          </div>

          <div className="card-body p-0">
            {shipments.length === 0 ? (
              <div className="text-center py-5">
                <PackageCheck size={44} className="text-muted mb-2" />
                <h6 className="fw-bold">No Shipments Found</h6>
                <p className="text-muted small">Dispatch confirmed orders from the Orders page to see tracking here.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light text-uppercase text-muted">
                    <tr>
                      <th>Order #</th>
                      <th>Courier</th>
                      <th>Consignment ID</th>
                      <th>Recipient</th>
                      <th>COD Amount</th>
                      <th>Status</th>
                      <th>Dispatched</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shipments.map(s => (
                      <tr key={s._id}>
                        <td>
                          <span className="fw-bold text-dark">{s.orderNumber}</span>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            {s.provider?.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          {s.trackingUrl ? (
                            <a
                              href={s.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary fw-bold text-decoration-none d-inline-flex align-items-center gap-1"
                            >
                              {s.consignmentId || s.trackingCode || 'Tracking Link'}
                              <ExternalLink size={12} />
                            </a>
                          ) : (
                            <span className="fw-bold">{s.consignmentId || s.trackingCode || '—'}</span>
                          )}
                        </td>
                        <td>
                          <div className="fw-bold">{s.recipientName || '—'}</div>
                          <div className="text-muted" style={{ fontSize: '11px' }}>{s.recipientPhone}</div>
                        </td>
                        <td className="fw-bold text-dark">{formatBDT(s.codAmount)}</td>
                        <td>
                          <span className={`badge ${
                            s.internalStatus === 'delivered' ? 'bg-success' :
                            s.internalStatus === 'returned' ? 'bg-danger' :
                            s.internalStatus === 'in_transit' ? 'bg-info text-dark' : 'bg-primary'
                          }`}>
                            {s.internalStatus?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="text-muted">
                          {s.dispatchedAt ? new Date(s.dispatchedAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-1 px-2"
                            title="Synchronize Live Status"
                            onClick={() => handleSyncShipment(s._id)}
                            disabled={syncingId === s._id}
                          >
                            <RefreshCw size={13} className={syncingId === s._id ? 'spin' : ''} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: COD SETTLEMENTS */}
      {activeTab === 'settlements' && (
        <div className="card shadow-sm border-0">
          <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
            <div>
              <h5 className="fw-bold mb-0 text-dark">Courier COD Payout Settlements</h5>
              <small className="text-muted">Reconcile cash collected by couriers into your bank or cash accounts.</small>
            </div>
            <a href="/admin/cod-settlements" className="btn btn-outline-primary btn-sm">
              Open Accounting COD Reconciler
            </a>
          </div>
          <div className="card-body p-0">
            {codSettlements.length === 0 ? (
              <div className="text-center py-5">
                <DollarSign size={44} className="text-muted mb-2" />
                <h6 className="fw-bold">No Settlements Recorded</h6>
                <p className="text-muted small">When courier sends bank deposits, record them in COD Settlements.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light text-uppercase text-muted">
                    <tr>
                      <th>Settlement #</th>
                      <th>Courier</th>
                      <th>Collected</th>
                      <th>Deductions (Fee/Charge)</th>
                      <th>Net Cash Deposited</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {codSettlements.map(st => (
                      <tr key={st._id}>
                        <td className="fw-bold text-primary">{st.settlementNumber}</td>
                        <td className="fw-bold text-dark">{st.courierName}</td>
                        <td>{formatBDT((st.totalCollectedAmount || 0) / 100)}</td>
                        <td className="text-danger">
                          -{formatBDT(((st.courierCharge || 0) + (st.codFee || 0) + (st.returnCharge || 0)) / 100)}
                        </td>
                        <td className="fw-bold text-success">
                          {formatBDT((st.netSettledAmount || 0) / 100)}
                        </td>
                        <td className="text-muted">
                          {st.settlementDate ? new Date(st.settlementDate).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ACTIVITY LOGS */}
      {activeTab === 'logs' && (
        <div className="card shadow-sm border-0">
          <div className="card-header bg-white py-3">
            <h5 className="fw-bold mb-0 text-dark">Courier Activity & Audit Logs</h5>
          </div>
          <div className="card-body p-0">
            {activityLogs.length === 0 ? (
              <div className="text-center py-5">
                <Activity size={44} className="text-muted mb-2" />
                <h6 className="fw-bold">No Activity Logs Yet</h6>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light text-uppercase text-muted">
                    <tr>
                      <th>Timestamp</th>
                      <th>Action Type</th>
                      <th>Provider</th>
                      <th>Status</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activityLogs.map(l => (
                      <tr key={l._id}>
                        <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>
                          {new Date(l.createdAt).toLocaleString()}
                        </td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            {l.type?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="fw-bold">{l.provider?.toUpperCase() || 'SYSTEM'}</td>
                        <td>
                          <span className={`badge ${l.status === 'success' ? 'bg-success' : l.status === 'failure' ? 'bg-danger' : 'bg-secondary'}`}>
                            {l.status}
                          </span>
                        </td>
                        <td className="text-dark">{l.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Courier Modal */}
      <AddCourierModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          loadAllData();
          setActiveTab('connected');
        }}
      />
    </div>
  );
}
