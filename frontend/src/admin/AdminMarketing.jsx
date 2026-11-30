import React, { useState } from 'react';
import { Megaphone, Globe, Search, Save } from 'lucide-react';

export default function AdminMarketing() {
  const [metaTitle, setMetaTitle] = useState('বস্ত্রবিলাস | আভিজাত্যের প্রতিটি বুনন — প্রিমিয়াম শাড়ি ও ট্র্যাডিশনাল ক্লথিং');
  const [metaDesc, setMetaDesc] = useState('বস্ত্রবিলাস - বাংলাদেশের ঐতিহ্যবাহী ও আধুনিক জামদানি, মসলিন, সিল্ক এবং প্রিমিয়াম পোশাকে আভিজাত্যের ছোঁয়া। ঘরে বসে ক্যাশ অন ডেলিভারিতে অর্ডার করুন।');
  const [fbPixel, setFbPixel] = useState('');
  const [googleAnalytics, setGoogleAnalytics] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      alert('Marketing and SEO configuration saved successfully.');
    }, 500);
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Marketing, SEO & Pixels
          </h1>
          <p className="text-secondary small mb-0">
            Configure homepage search metadata, Google Analytics (GA4), and Facebook Meta Pixel
          </p>
        </div>
      </div>

      <div className="bb-admin-card p-4">
        <form onSubmit={handleSave}>
          <h2 className="h5 fw-bold mb-3 pb-2 border-bottom text-dark">Search Engine Meta Tags</h2>
          <div className="mb-3">
            <label className="form-label small fw-bold text-secondary">Storefront Title Tag *</label>
            <input
              type="text"
              className="form-control"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              required
            />
          </div>
          <div className="mb-4">
            <label className="form-label small fw-bold text-secondary">Meta Description Tag *</label>
            <textarea
              rows="3"
              className="form-control"
              value={metaDesc}
              onChange={(e) => setMetaDesc(e.target.value)}
              required
            ></textarea>
          </div>

          <h2 className="h5 fw-bold mb-3 pb-2 border-bottom text-dark">Analytics & Tracking Pixels</h2>
          <div className="mb-3">
            <label className="form-label small fw-bold text-secondary">Facebook Meta Pixel ID</label>
            <input
              type="text"
              className="form-control"
              value={fbPixel}
              onChange={(e) => setFbPixel(e.target.value)}
              placeholder="e.g. 123456789012345"
            />
          </div>
          <div className="mb-4">
            <label className="form-label small fw-bold text-secondary">Google Analytics 4 Measurement ID</label>
            <input
              type="text"
              className="form-control"
              value={googleAnalytics}
              onChange={(e) => setGoogleAnalytics(e.target.value)}
              placeholder="e.g. G-XXXXXXXXXX"
            />
          </div>

          <button
            type="submit"
            className="bb-btn-primary d-flex align-items-center gap-2"
            disabled={saving}
            style={{ height: '46px' }}
          >
            <Save size={18} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  );
}
