import React, { useState, useEffect } from 'react';
import {
  X,
  Truck,
  CheckCircle,
  AlertCircle,
  KeyRound,
  Server,
  Layers,
  Search,
  Eye,
  EyeOff,
  RefreshCw,
  Zap,
  HelpCircle
} from 'lucide-react';
import adminCourierService from '../../services/adminCourierService';

export default function AddCourierModal({ isOpen, onClose, onSaved }) {
  const [providers, setProviders] = useState([]);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [searchProvider, setSearchProvider] = useState('');
  const [accountName, setAccountName] = useState('');
  const [environment, setEnvironment] = useState('production');
  const [isDefault, setIsDefault] = useState(false);
  const [credentials, setCredentials] = useState({});
  const [settings, setSettings] = useState({});
  const [showPasswords, setShowPasswords] = useState({});

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Pathao Dynamic Store selection
  const [fetchedStores, setFetchedStores] = useState([]);

  useEffect(() => {
    if (isOpen) {
      loadProviders();
      resetForm();
    }
  }, [isOpen]);

  const loadProviders = async () => {
    try {
      const res = await adminCourierService.getProviders();
      if (res.success) {
        setProviders(res.data);
        if (!selectedProviderId && res.data.length > 0) {
          handleSelectProvider(res.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load courier providers:', err);
    }
  };

  const resetForm = () => {
    setAccountName('');
    setEnvironment('production');
    setIsDefault(false);
    setCredentials({});
    setSettings({});
    setShowPasswords({});
    setTestResult(null);
    setErrorMsg('');
    setFetchedStores([]);
  };

  const handleSelectProvider = (provider) => {
    setSelectedProviderId(provider.id);
    setAccountName(`${provider.name} Account`);
    setEnvironment(provider.defaultEnvironment || 'production');
    setTestResult(null);
    setErrorMsg('');
    setFetchedStores([]);

    // Initialize defaults
    const initialCreds = {};
    (provider.requiredFields || []).forEach(f => {
      initialCreds[f.key] = '';
    });
    (provider.optionalFields || []).forEach(f => {
      initialCreds[f.key] = '';
    });
    setCredentials(initialCreds);

    const initialSettings = {};
    (provider.settingsFields || []).forEach(f => {
      if (f.default !== undefined) initialSettings[f.key] = f.default;
    });
    setSettings(initialSettings);
  };

  const selectedProvider = providers.find(p => p.id === selectedProviderId) || null;

  const handleCredentialChange = (key, val) => {
    setCredentials(prev => ({ ...prev, [key]: val }));
    setTestResult(null);
    setErrorMsg('');
  };

  const handleSettingChange = (key, val) => {
    setSettings(prev => ({ ...prev, [key]: val }));
  };

  const togglePasswordVisibility = (key) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTestConnection = async () => {
    if (!selectedProvider) return;
    setTesting(true);
    setTestResult(null);
    setErrorMsg('');

    try {
      const res = await adminCourierService.testConnection({
        provider: selectedProvider.id,
        credentials,
        environment
      });

      if (res.success) {
        setTestResult({
          success: true,
          message: res.message || 'Connection test successful!'
        });
        if (res.data?.stores) {
          setFetchedStores(res.data.stores);
          if (res.data.stores.length > 0 && !settings.defaultStoreId) {
            setSettings(prev => ({ ...prev, defaultStoreId: String(res.data.stores[0].store_id) }));
          }
        }
      } else {
        setTestResult({
          success: false,
          message: res.message || 'Connection test failed.'
        });
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: err.response?.data?.message || err.message || 'Connection test failed.'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedProvider) return;

    if (!accountName.trim()) {
      setErrorMsg('Please enter an account display name.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        provider: selectedProvider.id,
        accountName: accountName.trim(),
        credentials,
        settings,
        environment,
        isDefault,
        isActive: true
      };

      const res = await adminCourierService.createIntegration(payload);
      if (res.success) {
        onSaved(res.data);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to save courier integration.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const filteredProviders = providers.filter(p =>
    p.name.toLowerCase().includes(searchProvider.toLowerCase()) ||
    p.shortName.toLowerCase().includes(searchProvider.toLowerCase())
  );

  return (
    <div
      className="modal fade show d-block"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 1050 }}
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
              <h5 className="modal-title fw-bold mb-0">Connect Courier Provider</h5>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
              disabled={saving}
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

            {/* Step 1: Provider Selection */}
            <div className="mb-4">
              <label className="form-label fw-bold small text-muted text-uppercase mb-2">
                Step 1: Select Courier Provider
              </label>

              {/* Search filter */}
              <div className="input-group mb-2">
                <span className="input-group-text bg-white border-end-0">
                  <Search size={16} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search provider (Pathao, Steadfast, REDX, etc.)..."
                  value={searchProvider}
                  onChange={e => setSearchProvider(e.target.value)}
                />
              </div>

              {/* Providers Grid */}
              <div
                className="d-grid gap-2"
                style={{
                  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                  maxHeight: '180px',
                  overflowY: 'auto',
                  padding: '4px'
                }}
              >
                {filteredProviders.map(p => {
                  const isSelected = p.id === selectedProviderId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectProvider(p)}
                      className={`p-2 rounded border cursor-pointer text-start transition-all ${
                        isSelected
                          ? 'border-2 border-primary bg-white shadow-sm'
                          : 'bg-white border-light hover-shadow'
                      }`}
                      style={{
                        cursor: 'pointer',
                        borderColor: isSelected ? 'var(--brand-primary, #650D23)' : '#E2E8F0'
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-bold small text-truncate" style={{ color: '#1E293B' }}>
                          {p.shortName}
                        </span>
                        {isSelected && <CheckCircle size={14} className="text-success" />}
                      </div>
                      <div className="d-flex align-items-center gap-1">
                        {p.isDirectApiSupported ? (
                          <span className="badge bg-success-subtle text-success border border-success-subtle" style={{ fontSize: '10px' }}>
                            Direct API
                          </span>
                        ) : (
                          <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle" style={{ fontSize: '10px' }}>
                            Manual
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedProvider && (
              <form onSubmit={handleSave}>
                <div className="p-3 bg-white rounded border mb-3 shadow-sm">
                  <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                    <div>
                      <h6 className="fw-bold mb-0 text-dark">{selectedProvider.name}</h6>
                      <small className="text-muted">{selectedProvider.tagline}</small>
                    </div>
                    {selectedProvider.supportedEnvironments?.length > 1 && (
                      <div className="d-flex align-items-center gap-1">
                        <label className="small text-muted mb-0 me-1">Env:</label>
                        <select
                          className="form-select form-select-sm"
                          value={environment}
                          onChange={e => setEnvironment(e.target.value)}
                          style={{ width: '130px' }}
                        >
                          <option value="production">Production</option>
                          <option value="sandbox">Sandbox (Test)</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {!selectedProvider.isDirectApiSupported && selectedProvider.pendingIntegrationReason && (
                    <div className="alert alert-warning py-2 px-3 small mb-3 border-0">
                      <strong>Note:</strong> {selectedProvider.pendingIntegrationReason}
                    </div>
                  )}

                  {/* Account Name */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-dark">Account Display Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={accountName}
                      onChange={e => setAccountName(e.target.value)}
                      placeholder="e.g. Bostrobilash Main Account"
                      required
                    />
                  </div>

                  {/* Dynamic Credential Fields */}
                  <div className="row g-3">
                    {(selectedProvider.requiredFields || []).map(f => {
                      const isPwd = f.type === 'password';
                      const showPwd = showPasswords[f.key];
                      return (
                        <div key={f.key} className="col-12 col-md-6">
                          <label className="form-label small fw-bold text-dark">
                            {f.label} <span className="text-danger">*</span>
                          </label>
                          <div className="input-group">
                            <input
                              type={isPwd ? (showPwd ? 'text' : 'password') : f.type || 'text'}
                              className="form-control"
                              placeholder={f.placeholder}
                              value={credentials[f.key] || ''}
                              onChange={e => handleCredentialChange(f.key, e.target.value)}
                              required={f.required}
                              autoComplete="off"
                            />
                            {isPwd && (
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => togglePasswordVisibility(f.key)}
                              >
                                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                              </button>
                            )}
                          </div>
                          {f.description && <div className="form-text small" style={{ fontSize: '11px' }}>{f.description}</div>}
                        </div>
                      );
                    })}

                    {(selectedProvider.optionalFields || []).map(f => (
                      <div key={f.key} className="col-12 col-md-6">
                        <label className="form-label small fw-bold text-dark">{f.label}</label>
                        {f.type === 'textarea' ? (
                          <textarea
                            className="form-control"
                            rows="2"
                            placeholder={f.placeholder}
                            value={credentials[f.key] || ''}
                            onChange={e => handleCredentialChange(f.key, e.target.value)}
                          />
                        ) : (
                          <input
                            type={f.type || 'text'}
                            className="form-control"
                            placeholder={f.placeholder}
                            value={credentials[f.key] || ''}
                            onChange={e => handleCredentialChange(f.key, e.target.value)}
                          />
                        )}
                        {f.description && <div className="form-text small" style={{ fontSize: '11px' }}>{f.description}</div>}
                      </div>
                    ))}
                  </div>

                  {/* Provider Specific Settings (Stores, Delivery Types) */}
                  {(selectedProvider.settingsFields || []).length > 0 && (
                    <div className="mt-3 pt-3 border-top">
                      <h6 className="small fw-bold text-uppercase text-muted mb-2">Provider Settings</h6>
                      <div className="row g-3">
                        {selectedProvider.settingsFields.map(sf => {
                          if (sf.key === 'defaultStoreId') {
                            return (
                              <div key={sf.key} className="col-12 col-md-6">
                                <label className="form-label small fw-bold text-dark">{sf.label}</label>
                                <select
                                  className="form-select"
                                  value={settings[sf.key] || ''}
                                  onChange={e => handleSettingChange(sf.key, e.target.value)}
                                >
                                  <option value="">-- Select Store --</option>
                                  {fetchedStores.map(st => (
                                    <option key={st.store_id} value={st.store_id}>
                                      {st.store_name} ({st.store_address || 'Main'})
                                    </option>
                                  ))}
                                </select>
                                <div className="form-text small" style={{ fontSize: '11px' }}>
                                  {fetchedStores.length === 0
                                    ? 'Stores will populate after successful connection test.'
                                    : `${fetchedStores.length} stores loaded from Pathao.`}
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div key={sf.key} className="col-12 col-md-6">
                              <label className="form-label small fw-bold text-dark">{sf.label}</label>
                              <select
                                className="form-select"
                                value={settings[sf.key] || sf.default || ''}
                                onChange={e => handleSettingChange(sf.key, e.target.value)}
                              >
                                {(sf.options || []).map(opt => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Defaults */}
                  <div className="mt-3 pt-2">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="isDefaultCourierCheck"
                        checked={isDefault}
                        onChange={e => setIsDefault(e.target.checked)}
                      />
                      <label className="form-check-label small fw-bold text-dark" htmlFor="isDefaultCourierCheck">
                        Set as Default Courier for Order Dispatch
                      </label>
                    </div>
                  </div>
                </div>

                {/* Connection Test Feedback */}
                {testResult && (
                  <div
                    className={`alert ${
                      testResult.success ? 'alert-success' : 'alert-danger'
                    } py-2 px-3 small mb-3 border-0 shadow-sm d-flex align-items-center gap-2`}
                  >
                    {testResult.success ? (
                      <CheckCircle size={18} className="text-success flex-shrink-0" />
                    ) : (
                      <AlertCircle size={18} className="text-danger flex-shrink-0" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}

                {/* Modal Footer Controls */}
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4 pt-3 border-top">
                  <div>
                    {selectedProvider.isDirectApiSupported && selectedProvider.capabilities.canTestConnection && (
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                        onClick={handleTestConnection}
                        disabled={testing || saving}
                      >
                        {testing ? <RefreshCw size={14} className="spin" /> : <Zap size={14} />}
                        {testing ? 'Testing Connection...' : 'Test Connection'}
                      </button>
                    )}
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={onClose}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-burgundy btn-sm px-4 fw-bold text-white"
                      disabled={saving || testing}
                      style={{ backgroundColor: 'var(--brand-primary, #650D23)' }}
                    >
                      {saving ? 'Connecting...' : 'Save & Connect'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
