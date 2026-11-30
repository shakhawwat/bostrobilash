import React, { useState, useEffect } from 'react';
import { Save, AlertCircle, CheckCircle2, Store, Phone, Mail, MapPin, Share2, DollarSign } from 'lucide-react';
import adminSettingsService from '../services/adminSettingsService';
import adminAuthService from '../services/adminAuthService';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';

export default function AdminSettings() {
  const [formData, setFormData] = useState({
    storeName: '',
    tagline: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    socialLinks: {
      facebook: '',
      instagram: '',
      whatsapp: ''
    },
    cashOnDeliveryEnabled: true
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    adminSettingsService.getSettings()
      .then((res) => {
        if (mounted && res && res.success && res.data) {
          const s = res.data;
          setFormData({
            storeName: s.storeName || 'বস্ত্রবিলাস',
            tagline: s.tagline || 'আভিজাত্যের প্রতিটি বুনন',
            contactEmail: s.contactEmail || '',
            contactPhone: s.contactPhone || '',
            address: s.address || '',
            socialLinks: {
              facebook: s.socialLinks?.facebook || '',
              instagram: s.socialLinks?.instagram || '',
              whatsapp: s.socialLinks?.whatsapp || ''
            },
            cashOnDeliveryEnabled: s.cashOnDeliveryEnabled !== false
          });
        }
      })
      .catch((err) => {
        if (mounted) setError(err.response?.data?.message || 'Failed to load store settings.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('social_')) {
      const field = name.replace('social_', '');
      setFormData((prev) => ({
        ...prev,
        socialLinks: { ...prev.socialLinks, [field]: value }
      }));
    } else if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminSettingsService.updateSettings(formData, csrf.csrfToken);

      if (res && res.success) {
        setMessage('Settings saved successfully.');
      } else {
        throw new Error(res.message || 'Failed to save settings.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bb-admin-page text-center py-5 text-secondary">
        <div className="spinner-border spinner-border-sm me-2" role="status"></div>
        Loading store settings...
      </div>
    );
  }

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="mb-4">
        <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
          Store & Business Settings
        </h1>
        <p className="text-secondary small mb-0">
          Manage store branding, official contact channels, social profiles, and payment policies
        </p>
      </div>

      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2 mb-4" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {message && (
        <div className="alert alert-success d-flex align-items-center gap-2 mb-4" role="alert">
          <CheckCircle2 size={18} className="flex-shrink-0" />
          <div>{message}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ maxWidth: '840px' }}>
        {/* Section 1: Basic Identity */}
        <div className="bb-admin-card p-4 mb-4">
          <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
            <Store size={20} style={{ color: 'var(--admin-primary, #650D23)' }} />
            <h2 className="h6 fw-bold mb-0 text-dark">
              Store Identity
            </h2>
          </div>

          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label small fw-bold text-secondary">Store Name *</label>
              <input
                type="text"
                name="storeName"
                className="form-control"
                value={formData.storeName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small fw-bold text-secondary">Brand Tagline</label>
              <input
                type="text"
                name="tagline"
                className="form-control"
                value={formData.tagline}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Contact Information */}
        <div className="bb-admin-card p-4 mb-4">
          <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
            <Phone size={20} className="text-success" />
            <h2 className="h6 fw-bold mb-0 text-dark">
              Contact & Address Details
            </h2>
          </div>

          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label small fw-bold text-secondary">Contact Phone</label>
              <input
                type="text"
                name="contactPhone"
                className="form-control"
                placeholder="e.g. +880 1711-XXXXXX"
                value={formData.contactPhone}
                onChange={handleChange}
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small fw-bold text-secondary">Contact Email</label>
              <input
                type="email"
                name="contactEmail"
                className="form-control"
                placeholder="info@bostrobilash.com"
                value={formData.contactEmail}
                onChange={handleChange}
              />
            </div>
            <div className="col-12">
              <label className="form-label small fw-bold text-secondary">Physical Store / Office Address</label>
              <textarea
                name="address"
                className="form-control"
                rows="2"
                placeholder="Official address in Bangladesh..."
                value={formData.address}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Social Links */}
        <div className="bb-admin-card p-4 mb-4">
          <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
            <Share2 size={20} className="text-info" />
            <h2 className="h6 fw-bold mb-0 text-dark">
              Social Media & Messaging
            </h2>
          </div>

          <div className="row g-3">
            <div className="col-12 col-md-4">
              <label className="form-label small fw-bold text-secondary">Facebook Page URL</label>
              <input
                type="url"
                name="social_facebook"
                className="form-control"
                placeholder="https://facebook.com/..."
                value={formData.socialLinks.facebook}
                onChange={handleChange}
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-bold text-secondary">Instagram Profile URL</label>
              <input
                type="url"
                name="social_instagram"
                className="form-control"
                placeholder="https://instagram.com/..."
                value={formData.socialLinks.instagram}
                onChange={handleChange}
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-bold text-secondary">WhatsApp Phone / Link</label>
              <input
                type="text"
                name="social_whatsapp"
                className="form-control"
                placeholder="017XXXXXXXX"
                value={formData.socialLinks.whatsapp}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Section 4: Payment Preferences */}
        <div className="bb-admin-card p-4 mb-4">
          <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
            <DollarSign size={20} className="text-warning" />
            <h2 className="h6 fw-bold mb-0 text-dark">
              Payment Policy
            </h2>
          </div>

          <div className="form-check form-switch py-2">
            <input
              type="checkbox"
              id="codSwitch"
              name="cashOnDeliveryEnabled"
              className="form-check-input"
              checked={formData.cashOnDeliveryEnabled}
              onChange={handleChange}
            />
            <label className="form-check-label fw-bold text-dark ms-2" htmlFor="codSwitch">
              Cash on Delivery (COD) Permanent Active Mode
            </label>
          </div>
        </div>

        <div className="d-flex justify-content-end mb-5">
          <Button
            type="submit"
            variant="primary"
            loading={saving}
            className="bb-btn-primary d-inline-flex align-items-center gap-2 px-4"
            style={{ height: '46px' }}
          >
            <Save size={18} />
            <span>Save Settings</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
