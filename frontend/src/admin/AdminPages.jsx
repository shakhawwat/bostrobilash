import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { FileText, Save, RefreshCw } from 'lucide-react';

export default function AdminPages() {
  const [pages, setPages] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('about');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Edit fields
  const [titleBn, setTitleBn] = useState('');
  const [contentBn, setContentBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [contentEn, setContentEn] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminAccountingService.getPages();
      if (res.success && res.data.length > 0) {
        setPages(res.data);
        const current = res.data.find(p => p.slug === selectedSlug) || res.data[0];
        setSelectedSlug(current.slug);
        setTitleBn(current.titleBn || '');
        setContentBn(current.contentBn || '');
        setTitleEn(current.titleEn || '');
        setContentEn(current.contentEn || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectPage = (slug) => {
    setSelectedSlug(slug);
    const current = pages.find(p => p.slug === slug);
    if (current) {
      setTitleBn(current.titleBn || '');
      setContentBn(current.contentBn || '');
      setTitleEn(current.titleEn || '');
      setContentEn(current.contentEn || '');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAccountingService.updatePage(selectedSlug, {
        titleBn,
        contentBn,
        titleEn,
        contentEn
      });
      alert('Page content updated successfully.');
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Store Policies & Static Pages
          </h1>
          <p className="text-secondary small mb-0">
            Edit content for About Us, Terms & Conditions, Return Policy, and Privacy Policy
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-md-4">
          <div className="bb-admin-card p-3">
            <h2 className="h6 fw-bold mb-3 pb-2 border-bottom text-dark">Website Pages</h2>
            <div className="list-group list-group-flush">
              {pages.map((p) => (
                <button
                  key={p.slug}
                  className={`list-group-item list-group-item-action border-0 rounded-3 mb-1 text-start p-3 ${
                    selectedSlug === p.slug ? 'bg-light text-dark fw-bold border-start border-4 border-danger' : 'bg-transparent text-secondary'
                  }`}
                  onClick={() => handleSelectPage(p.slug)}
                >
                  <div className="text-dark fw-semibold">{p.titleBn || p.titleEn}</div>
                  <div className="small font-monospace text-secondary">/{p.slug}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12 col-md-8">
          <div className="bb-admin-card p-4">
            <form onSubmit={handleSave}>
              <h2 className="h6 fw-bold mb-3 pb-2 border-bottom text-dark">
                Edit Content: <span className="text-uppercase text-secondary">/{selectedSlug}</span>
              </h2>

              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold text-secondary">Title (Bengali) *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold text-secondary">Title (English) *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary">Content Body (Bengali) *</label>
                <textarea
                  rows="6"
                  className="form-control"
                  value={contentBn}
                  onChange={(e) => setContentBn(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label small fw-bold text-secondary">Content Body (English) *</label>
                <textarea
                  rows="6"
                  className="form-control"
                  value={contentEn}
                  onChange={(e) => setContentEn(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="bb-btn-primary d-flex align-items-center gap-2 px-4"
                disabled={saving}
                style={{ height: '46px' }}
              >
                <Save size={18} />
                <span>{saving ? 'Saving...' : 'Save Page Content'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
