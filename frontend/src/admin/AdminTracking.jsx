import React, { useState, useEffect } from 'react';
import {
  Activity,
  Layers,
  Settings as SettingsIcon,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Shield,
  Send,
  Eye,
  Server,
  Filter,
  ChevronLeft,
  ChevronRight,
  Database
} from 'lucide-react';
import api from '../services/api';
import adminAuthService from '../services/adminAuthService';
import StatusBadge from './components/StatusBadge';

export default function AdminTracking() {
  const [activeTab, setActiveTab] = useState('settings'); // 'settings' | 'overview' | 'logs'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [notice, setNotice] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    pixelEnabled: false,
    pixelId: '',
    domain: 'bostrobilash.online',
    eventTracking: {
      pageView: true,
      viewContent: true,
      search: true,
      addToCart: true,
      addToWishlist: true,
      initiateCheckout: true,
      purchase: true,
      contact: true
    },
    capiEnabled: false,
    datasetId: '',
    accessToken: '',
    testEventCode: '',
    purchaseStrategy: 'order_created',
    requireConsent: false,
    disableDevTraffic: true,
    hasAccessToken: false
  });

  const [metaInfo, setMetaInfo] = useState({
    lastUpdatedBy: 'System',
    updatedAt: null,
    lastTestConnectionAt: null,
    lastTestConnectionStatus: 'none',
    lastTestConnectionMessage: '',
    lastSuccessfulEventAt: null,
    lastFailedEventAt: null,
    lastErrorMessage: ''
  });

  // Overview Stats
  const [stats, setStats] = useState({
    pageViews: 0,
    viewContent: 0,
    addToCart: 0,
    initiateCheckout: 0,
    purchase: 0,
    orderPlaced: 0,
    contact: 0,
    browserTotal: 0,
    capiAccepted: 0,
    capiFailed: 0
  });
  const [statsRange, setStatsRange] = useState('30d');
  const [loadingStats, setLoadingStats] = useState(false);

  // Event Logs State
  const [logs, setLogs] = useState([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logsFilter, setLogsFilter] = useState({
    eventName: 'all',
    source: 'all',
    status: 'all'
  });
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Load Settings
  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tracking/admin/settings');
      if (res.data?.success && res.data.data) {
        const d = res.data.data;
        setFormData({
          pixelEnabled: d.pixelEnabled || false,
          pixelId: d.pixelId || '',
          domain: d.domain || 'bostrobilash.online',
          eventTracking: d.eventTracking || {
            pageView: true,
            viewContent: true,
            search: true,
            addToCart: true,
            addToWishlist: true,
            initiateCheckout: true,
            purchase: true,
            contact: true
          },
          capiEnabled: d.capiEnabled || false,
          datasetId: d.datasetId || '',
          accessToken: '',
          testEventCode: d.testEventCode || '',
          purchaseStrategy: d.purchaseStrategy || 'order_created',
          requireConsent: d.requireConsent || false,
          disableDevTraffic: d.disableDevTraffic !== false,
          hasAccessToken: Boolean(d.hasAccessToken)
        });
        setMetaInfo({
          lastUpdatedBy: d.lastUpdatedBy,
          updatedAt: d.updatedAt,
          lastTestConnectionAt: d.lastTestConnectionAt,
          lastTestConnectionStatus: d.lastTestConnectionStatus,
          lastTestConnectionMessage: d.lastTestConnectionMessage,
          lastSuccessfulEventAt: d.lastSuccessfulEventAt,
          lastFailedEventAt: d.lastFailedEventAt,
          lastErrorMessage: d.lastErrorMessage
        });
      }
    } catch (err) {
      console.error('Failed to load tracking settings:', err);
      setNotice({ type: 'danger', message: 'Failed to load tracking configuration.' });
    } finally {
      setLoading(false);
    }
  };

  // Load Stats
  const loadStats = async () => {
    setLoadingStats(true);
    try {
      const res = await api.get(`/tracking/admin/stats?range=${statsRange}`);
      if (res.data?.success && res.data.data) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  // Load Event Logs
  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const params = new URLSearchParams({
        page: logsPage,
        limit: 15,
        eventName: logsFilter.eventName,
        source: logsFilter.source,
        status: logsFilter.status
      });
      const res = await api.get(`/tracking/admin/logs?${params.toString()}`);
      if (res.data?.success) {
        setLogs(res.data.data);
        setLogsTotal(res.data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load event logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') loadStats();
    if (activeTab === 'logs') loadLogs();
  }, [activeTab, statsRange, logsPage, logsFilter]);

  // Save Settings
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    // Pixel ID format validation
    if (formData.pixelEnabled) {
      const cleanId = String(formData.pixelId).trim();
      if (!/^\d{8,25}$/.test(cleanId)) {
        setNotice({
          type: 'danger',
          message: 'Invalid Meta Pixel ID. Pixel ID must contain 8 to 25 numeric digits.'
        });
        setSaving(false);
        return;
      }
    }

    try {
      const csrf = await adminAuthService.getCsrfToken();
      const payload = {
        ...formData
      };
      if (!payload.accessToken) delete payload.accessToken;

      const res = await api.put('/tracking/admin/settings', payload, {
        headers: { 'X-CSRF-Token': csrf.csrfToken }
      });

      if (res.data?.success) {
        setNotice({ type: 'success', message: 'Tracking settings saved successfully!' });
        loadSettings();
      } else {
        setNotice({ type: 'danger', message: res.data?.message || 'Failed to save settings.' });
      }
    } catch (err) {
      setNotice({
        type: 'danger',
        message: err.response?.data?.message || 'Error occurred while saving tracking settings.'
      });
    } finally {
      setSaving(false);
    }
  };

  // Test CAPI Connection
  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const csrf = await adminAuthService.getCsrfToken();
      const payload = {
        datasetId: formData.datasetId || formData.pixelId,
        testEventCode: formData.testEventCode
      };
      if (formData.accessToken) {
        payload.accessToken = formData.accessToken;
      }

      const res = await api.post('/tracking/admin/test-connection', payload, {
        headers: { 'X-CSRF-Token': csrf.csrfToken }
      });

      setTestResult({
        success: res.data?.success,
        message: res.data?.message || (res.data?.success ? 'Connection verified!' : 'Connection test failed.')
      });
      loadSettings();
    } catch (err) {
      setTestResult({
        success: false,
        message: err.response?.data?.message || 'Connection test error occurred.'
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="container-fluid p-3 p-md-4">
      {/* Top Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded"
              style={{ width: '36px', height: '36px', backgroundColor: '#EAF1FF', color: '#1D4ED8' }}
            >
              <Activity size={20} />
            </span>
            <h1 className="h4 fw-bold mb-0" style={{ color: '#172033' }}>
              Meta Pixel & Conversions API
            </h1>
          </div>
          <p className="text-secondary small mb-0 mt-1">
            Configure Meta Pixel, server Conversions API (CAPI), and Cash on Delivery purchase tracking without code changes.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <a
            href="https://business.facebook.com/events_manager2"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
            style={{ fontWeight: 600, padding: '7px 14px' }}
          >
            <ExternalLink size={15} />
            Meta Events Manager
          </a>
        </div>
      </div>

      {notice && (
        <div className={`alert alert-${notice.type} alert-dismissible fade show d-flex align-items-center gap-2 mb-4`} role="alert">
          {notice.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <div>{notice.message}</div>
          <button type="button" className="btn-close" onClick={() => setNotice(null)} aria-label="Close" />
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="d-flex gap-2 border-bottom mb-4 pb-2">
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'settings' ? 'btn-primary' : 'btn-light text-dark'}`}
          onClick={() => setActiveTab('settings')}
          style={{ fontWeight: 600, padding: '8px 16px' }}
        >
          <SettingsIcon size={16} className="me-1 inline" />
          Tracking Configuration
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'overview' ? 'btn-primary' : 'btn-light text-dark'}`}
          onClick={() => setActiveTab('overview')}
          style={{ fontWeight: 600, padding: '8px 16px' }}
        >
          <Activity size={16} className="me-1 inline" />
          Event Overview
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'logs' ? 'btn-primary' : 'btn-light text-dark'}`}
          onClick={() => setActiveTab('logs')}
          style={{ fontWeight: 600, padding: '8px 16px' }}
        >
          <Layers size={16} className="me-1 inline" />
          Event Transmission Logs
        </button>
      </div>

      {/* TAB 1: SETTINGS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSave}>
          <div className="row g-4">
            {/* Meta Pixel Card */}
            <div className="col-12 col-lg-6">
              <div className="bb-admin-card h-100 p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded"
                      style={{ width: '32px', height: '32px', backgroundColor: '#EAF1FF', color: '#1D4ED8' }}
                    >
                      <Eye size={18} />
                    </span>
                    <h2 className="h6 fw-bold mb-0" style={{ color: '#172033' }}>
                      Browser Meta Pixel
                    </h2>
                  </div>
                  <StatusBadge
                    status={formData.pixelEnabled && formData.pixelId ? 'active' : 'inactive'}
                    label={formData.pixelEnabled && formData.pixelId ? 'Enabled' : 'Disabled'}
                  />
                </div>

                <p className="text-secondary small mb-3">
                  Tracks customer actions directly within their web browser. Changes apply immediately to storefront visitors.
                </p>

                <div className="form-check form-switch mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="pixelEnabledSwitch"
                    checked={formData.pixelEnabled}
                    onChange={(e) => setFormData({ ...formData, pixelEnabled: e.target.checked })}
                  />
                  <label className="form-check-label fw-semibold" htmlFor="pixelEnabledSwitch" style={{ color: '#172033' }}>
                    Enable Meta Pixel Tracking
                  </label>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#172033' }}>
                    Meta Pixel ID / Dataset ID <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 1234567890123456"
                    value={formData.pixelId}
                    onChange={(e) => setFormData({ ...formData, pixelId: e.target.value })}
                    required={formData.pixelEnabled}
                  />
                  <div className="form-text small text-secondary">
                    Find this 15–16 digit number inside your Meta Events Manager Data Sources.
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#172033' }}>
                    Registered Domain
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.domain}
                    onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  />
                </div>

                {/* Event Selectors */}
                <div className="mb-2">
                  <label className="form-label fw-semibold d-block" style={{ color: '#172033' }}>
                    Active Standard Events
                  </label>
                  <div className="row g-2">
                    {[
                      { key: 'pageView', label: 'PageView (All pages)' },
                      { key: 'viewContent', label: 'ViewContent (Product views)' },
                      { key: 'search', label: 'Search (Product search)' },
                      { key: 'addToCart', label: 'AddToCart (Add to bag)' },
                      { key: 'addToWishlist', label: 'AddToWishlist' },
                      { key: 'initiateCheckout', label: 'InitiateCheckout' },
                      { key: 'purchase', label: 'Purchase / OrderPlaced' },
                      { key: 'contact', label: 'Contact (Support inquiries)' }
                    ].map((item) => (
                      <div className="col-6" key={item.key}>
                        <div className="form-check">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id={`event_${item.key}`}
                            checked={Boolean(formData.eventTracking[item.key])}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                eventTracking: {
                                  ...formData.eventTracking,
                                  [item.key]: e.target.checked
                                }
                              })
                            }
                          />
                          <label className="form-check-label small" htmlFor={`event_${item.key}`}>
                            {item.label}
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Conversions API (CAPI) Card */}
            <div className="col-12 col-lg-6">
              <div className="bb-admin-card h-100 p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded"
                      style={{ width: '32px', height: '32px', backgroundColor: '#F3ECFF', color: '#6D28D9' }}
                    >
                      <Server size={18} />
                    </span>
                    <h2 className="h6 fw-bold mb-0" style={{ color: '#172033' }}>
                      Server Conversions API (CAPI)
                    </h2>
                  </div>
                  <StatusBadge
                    status={formData.capiEnabled && formData.hasAccessToken ? 'active' : 'inactive'}
                    label={formData.capiEnabled && formData.hasAccessToken ? 'Active' : 'Optional / Off'}
                  />
                </div>

                <p className="text-secondary small mb-3">
                  Transmits verified purchase and conversion events directly from the server to Meta Graph API v22.0.
                </p>

                <div className="form-check form-switch mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="capiEnabledSwitch"
                    checked={formData.capiEnabled}
                    onChange={(e) => setFormData({ ...formData, capiEnabled: e.target.checked })}
                  />
                  <label className="form-check-label fw-semibold" htmlFor="capiEnabledSwitch" style={{ color: '#172033' }}>
                    Enable Server Conversions API
                  </label>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#172033' }}>
                    Dataset ID (if different from Pixel ID)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Defaults to Pixel ID if blank"
                    value={formData.datasetId}
                    onChange={(e) => setFormData({ ...formData, datasetId: e.target.value })}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#172033' }}>
                    Conversions API Access Token
                  </label>
                  <div className="input-group">
                    <input
                      type="password"
                      className="form-control"
                      placeholder={formData.hasAccessToken ? 'Token securely saved (Enter new to replace)' : 'EAAB... (Paste System User Access Token)'}
                      value={formData.accessToken}
                      onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                    />
                    <span className="input-group-text bg-white">
                      <Shield size={16} className={formData.hasAccessToken ? 'text-success' : 'text-muted'} />
                    </span>
                  </div>
                  <div className="form-text small text-secondary">
                    Tokens are encrypted with AES-256-GCM server-side and never exposed back to the browser.
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#172033' }}>
                    Test Event Code (Meta Test Events Tab)
                  </label>
                  <div className="d-flex gap-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. TEST12345"
                      value={formData.testEventCode}
                      onChange={(e) => setFormData({ ...formData, testEventCode: e.target.value })}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-primary text-nowrap"
                      onClick={handleTestConnection}
                      disabled={testing || (!formData.hasAccessToken && !formData.accessToken)}
                    >
                      {testing ? <RefreshCw size={15} className="spinner-border spinner-border-sm me-1" /> : <Send size={15} className="me-1 inline" />}
                      Test Connection
                    </button>
                  </div>
                  <div className="form-text small text-secondary">
                    Optional code from Meta Events Manager &gt; Test Events to see live server payloads.
                  </div>
                </div>

                {testResult && (
                  <div className={`alert alert-${testResult.success ? 'success' : 'danger'} py-2 px-3 small mb-0`}>
                    <strong>{testResult.success ? 'Success: ' : 'Error: '}</strong>
                    {testResult.message}
                  </div>
                )}
              </div>
            </div>

            {/* COD Strategy & Privacy */}
            <div className="col-12">
              <div className="bb-admin-card p-4">
                <h2 className="h6 fw-bold mb-3" style={{ color: '#172033' }}>
                  Cash on Delivery (COD) Purchase Conversion Strategy
                </h2>

                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <div
                      className={`p-3 rounded border cursor-pointer ${formData.purchaseStrategy === 'order_created' ? 'border-primary bg-light' : ''}`}
                      onClick={() => setFormData({ ...formData, purchaseStrategy: 'order_created' })}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="radio"
                          name="purchaseStrategy"
                          id="strategyCreated"
                          checked={formData.purchaseStrategy === 'order_created'}
                          onChange={() => setFormData({ ...formData, purchaseStrategy: 'order_created' })}
                        />
                        <label className="form-check-label fw-bold" htmlFor="strategyCreated" style={{ color: '#172033' }}>
                          Option A: Report Purchase on Order Placement (Standard)
                        </label>
                      </div>
                      <p className="text-secondary small mt-2 mb-0 ps-4">
                        Sends a standard <code>Purchase</code> event immediately upon website checkout submission.
                        Deduplicated across browser Pixel and server CAPI via matching Order ID.
                      </p>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div
                      className={`p-3 rounded border cursor-pointer ${formData.purchaseStrategy === 'delivery_confirmed' ? 'border-primary bg-light' : ''}`}
                      onClick={() => setFormData({ ...formData, purchaseStrategy: 'delivery_confirmed' })}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="radio"
                          name="purchaseStrategy"
                          id="strategyDelivered"
                          checked={formData.purchaseStrategy === 'delivery_confirmed'}
                          onChange={() => setFormData({ ...formData, purchaseStrategy: 'delivery_confirmed' })}
                        />
                        <label className="form-check-label fw-bold" htmlFor="strategyDelivered" style={{ color: '#172033' }}>
                          Option B: Report Purchase on Delivered & Paid
                        </label>
                      </div>
                      <p className="text-secondary small mt-2 mb-0 ps-4">
                        Sends a custom <code>OrderPlaced</code> event upon checkout, then fires official <code>Purchase</code> via Conversions API only when store admin marks order as Delivered.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-top pt-3 mt-4">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="disableDevTraffic"
                          checked={formData.disableDevTraffic}
                          onChange={(e) => setFormData({ ...formData, disableDevTraffic: e.target.checked })}
                        />
                        <label className="form-check-label small fw-semibold" htmlFor="disableDevTraffic" style={{ color: '#172033' }}>
                          Exclude Administrator & Local Development Traffic
                        </label>
                        <div className="form-text small text-secondary">
                          Prevents test browsing from skewing live pixel analytics.
                        </div>
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="requireConsent"
                          checked={formData.requireConsent}
                          onChange={(e) => setFormData({ ...formData, requireConsent: e.target.checked })}
                        />
                        <label className="form-check-label small fw-semibold" htmlFor="requireConsent" style={{ color: '#172033' }}>
                          Enforce Cookie / Advertising Tracking Consent Banner
                        </label>
                        <div className="form-text small text-secondary">
                          Pixel will not execute until customer explicitly grants consent.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
                  <div className="text-secondary small">
                    Last modified by: <strong className="text-dark">{metaInfo.lastUpdatedBy}</strong>
                    {metaInfo.updatedAt && ` on ${new Date(metaInfo.updatedAt).toLocaleDateString('en-GB')}`}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-action-save d-flex align-items-center gap-2 px-4 py-2"
                    disabled={saving}
                    style={{ fontWeight: 600 }}
                  >
                    {saving ? <RefreshCw size={16} className="spinner-border spinner-border-sm" /> : <CheckCircle size={16} />}
                    Save Tracking Settings
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: OVERVIEW */}
      {activeTab === 'overview' && (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2 className="h6 fw-bold mb-0" style={{ color: '#172033' }}>
              Tracking Event Counts & Transmission
            </h2>
            <div className="d-flex gap-2">
              {['today', '7d', '30d'].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`btn btn-sm ${statsRange === r ? 'btn-dark' : 'btn-outline-secondary'}`}
                  onClick={() => setStatsRange(r)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {r === 'today' ? 'Today' : `Last ${r}`}
                </button>
              ))}
            </div>
          </div>

          <div className="row g-3 mb-4">
            {[
              { label: 'Page Views', val: stats.pageViews, color: '#1D4ED8', bg: '#EAF1FF' },
              { label: 'Product Views', val: stats.viewContent, color: '#4338CA', bg: '#EEF0FF' },
              { label: 'Add to Cart', val: stats.addToCart, color: '#9A3412', bg: '#FFF3E5' },
              { label: 'Checkout Started', val: stats.initiateCheckout, color: '#6D28D9', bg: '#F3ECFF' },
              { label: 'Orders Placed', val: stats.orderPlaced || stats.purchase, color: '#166534', bg: '#EAF8EE' },
              { label: 'Purchases (Delivered / Confirmed)', val: stats.purchase, color: '#15803D', bg: '#EAF8EE' }
            ].map((kpi, idx) => (
              <div className="col-12 col-sm-6 col-lg-4" key={idx}>
                <div className="bb-admin-card p-3 h-100">
                  <div className="text-secondary small fw-semibold mb-1">{kpi.label}</div>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fs-3 fw-bold" style={{ color: kpi.color }}>
                      {loadingStats ? '...' : kpi.val.toLocaleString()}
                    </span>
                    <span
                      className="rounded-circle p-2"
                      style={{ backgroundColor: kpi.bg, color: kpi.color }}
                    >
                      <Activity size={18} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Source Breakdown */}
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <div className="bb-admin-card p-3">
                <div className="text-secondary small fw-semibold">Browser Pixel Events Fired</div>
                <div className="fs-3 fw-bold text-primary mt-1">
                  {loadingStats ? '...' : stats.browserTotal.toLocaleString()}
                </div>
                <div className="small text-muted mt-1">Directly dispatched via frontend fbq script</div>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="bb-admin-card p-3">
                <div className="text-secondary small fw-semibold">CAPI Events Accepted by Meta</div>
                <div className="fs-3 fw-bold text-success mt-1">
                  {loadingStats ? '...' : stats.capiAccepted.toLocaleString()}
                </div>
                <div className="small text-muted mt-1">Server transmissions confirmed with HTTP 200</div>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="bb-admin-card p-3">
                <div className="text-secondary small fw-semibold">CAPI Transmissions Failed</div>
                <div className="fs-3 fw-bold text-danger mt-1">
                  {loadingStats ? '...' : stats.capiFailed.toLocaleString()}
                </div>
                <div className="small text-muted mt-1">Events rejected due to credentials or rate limits</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOGS */}
      {activeTab === 'logs' && (
        <div className="bb-admin-card p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <h2 className="h6 fw-bold mb-0" style={{ color: '#172033' }}>
              Transmission Event Logs ({logsTotal})
            </h2>

            {/* Filters */}
            <div className="d-flex gap-2">
              <select
                className="form-select form-select-sm"
                value={logsFilter.eventName}
                onChange={(e) => setLogsFilter({ ...logsFilter, eventName: e.target.value })}
              >
                <option value="all">All Events</option>
                <option value="PageView">PageView</option>
                <option value="ViewContent">ViewContent</option>
                <option value="AddToCart">AddToCart</option>
                <option value="InitiateCheckout">InitiateCheckout</option>
                <option value="Purchase">Purchase</option>
                <option value="OrderPlaced">OrderPlaced</option>
              </select>

              <select
                className="form-select form-select-sm"
                value={logsFilter.source}
                onChange={(e) => setLogsFilter({ ...logsFilter, source: e.target.value })}
              >
                <option value="all">All Sources</option>
                <option value="browser_pixel">Browser Pixel</option>
                <option value="server_capi">Server CAPI</option>
              </select>

              <select
                className="form-select form-select-sm"
                value={logsFilter.status}
                onChange={(e) => setLogsFilter({ ...logsFilter, status: e.target.value })}
              >
                <option value="all">All Statuses</option>
                <option value="sent">Sent</option>
                <option value="accepted">Accepted</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table align-middle bb-admin-table table-hover mb-0">
              <thead>
                <tr>
                  <th>Event Name</th>
                  <th>Event ID</th>
                  <th>Source</th>
                  <th>Order No.</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {loadingLogs ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-muted">
                      Loading event logs...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-muted">
                      No tracking events logged yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id}>
                      <td className="fw-semibold text-dark">{log.eventName}</td>
                      <td className="font-monospace small text-secondary">{log.eventId}</td>
                      <td>
                        <span className={`badge ${log.source === 'server_capi' ? 'bb-badge-purple' : 'bb-badge-blue'}`}>
                          {log.source === 'server_capi' ? 'Server CAPI' : 'Browser Pixel'}
                        </span>
                      </td>
                      <td className="font-monospace small">{log.orderNumber || '—'}</td>
                      <td className="fw-semibold">
                        {log.value > 0 ? `৳${log.value.toLocaleString()}` : '—'}
                      </td>
                      <td>
                        <StatusBadge
                          status={log.status === 'accepted' || log.status === 'sent' ? 'active' : 'cancelled'}
                          label={log.status}
                        />
                      </td>
                      <td className="text-secondary small">
                        {new Date(log.createdAt).toLocaleString('en-GB')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {logsTotal > 15 && (
            <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
              <span className="small text-secondary">
                Showing page {logsPage} of {Math.ceil(logsTotal / 15)}
              </span>
              <div className="btn-group btn-group-sm">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={logsPage <= 1}
                  onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={logsPage >= Math.ceil(logsTotal / 15)}
                  onClick={() => setLogsPage((p) => p + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
