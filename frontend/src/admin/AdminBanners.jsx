import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Edit2,
  Trash2,
  Upload,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye
} from 'lucide-react';
import adminBannerService from '../services/adminBannerService';
import adminUploadService from '../services/adminUploadService';
import adminAuthService from '../services/adminAuthService';
import StatusLabel from './components/StatusLabel';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import { getImageUrl } from '../utils/imageUtils';

export default function AdminBanners() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    titleEn: '',
    subtitle: '',
    subtitleEn: '',
    image: '',
    imageEn: '',
    mobileImage: '',
    buttonText: 'কালেকশন দেখুন',
    buttonTextEn: 'View Collection',
    targetUrl: '/shop',
    sortOrder: 0,
    isActive: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delete State
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminBannerService.getBanners();
      if (res && res.success) {
        setBanners(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load banners.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const handleOpenModal = (banner = null) => {
    setError(null);
    setSuccessMsg(null);
    if (banner) {
      setEditingBanner(banner);
      setFormData({
        title: banner.title || '',
        titleEn: banner.titleEn || '',
        subtitle: banner.subtitle || '',
        subtitleEn: banner.subtitleEn || '',
        image: banner.image || '',
        imageEn: banner.imageEn || '',
        mobileImage: banner.mobileImage || '',
        buttonText: banner.buttonText || 'কালেকশন দেখুন',
        buttonTextEn: banner.buttonTextEn || 'View Collection',
        targetUrl: banner.targetUrl || '/shop',
        sortOrder: banner.sortOrder || 0,
        isActive: banner.isActive !== false
      });
    } else {
      setEditingBanner(null);
      setFormData({
        title: '',
        titleEn: '',
        subtitle: '',
        subtitleEn: '',
        image: '',
        imageEn: '',
        mobileImage: '',
        buttonText: 'কালেকশন দেখুন',
        buttonTextEn: 'View Collection',
        targetUrl: '/shop',
        sortOrder: banners.length + 1,
        isActive: true
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingBanner(null);
  };

  const handleImageUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();
      const uploadForm = new FormData();
      uploadForm.append('images', file);

      const res = await adminUploadService.uploadImages(uploadForm, csrf.csrfToken, 'banners');
      if (res && res.success && res.url) {
        setFormData((prev) => ({ ...prev, [fieldName]: res.url }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();

      if (editingBanner) {
        const res = await adminBannerService.updateBanner(editingBanner._id, formData, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg('Banner updated successfully.');
        }
      } else {
        const res = await adminBannerService.createBanner(formData, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg('New banner created successfully.');
        }
      }

      handleCloseModal();
      fetchBanners();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save banner.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminBannerService.deleteBanner(deleteId, csrf.csrfToken);
      if (res && res.success) {
        setSuccessMsg('Banner deleted successfully.');
        setDeleteId(null);
        fetchBanners();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete banner.');
      setDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Homepage Sliders & Hero Banners
          </h1>
          <p className="text-secondary small mb-0">
            Manage promotional sliding banners, CTA buttons, and storefront landing images
          </p>
        </div>
        <button
          type="button"
          className="bb-btn-primary d-flex align-items-center gap-2"
          onClick={() => handleOpenModal()}
          style={{ height: '44px' }}
        >
          <Plus size={18} />
          <span>Add New Banner</span>
        </button>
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

      {/* Banner Cards / List */}
      <div className="bb-admin-card overflow-hidden">
        {loading ? (
          <div className="py-5 text-center text-secondary">
            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
            Loading banners...
          </div>
        ) : banners.length === 0 ? (
          <div className="text-center py-5 text-secondary">
            <ImageIcon size={40} className="mb-2 text-muted d-block mx-auto" />
            <p className="mb-0">No homepage banners found.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle bb-admin-table table-hover mb-0">
              <thead>
                <tr>
                  <th style={{ width: '90px' }}>Preview</th>
                  <th>Title & Subtitle</th>
                  <th>Button & Target Link</th>
                  <th className="text-center">Sort Order</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((b) => {
                  const imgUrl = b.image ? getImageUrl(b.image) : '/images/placeholder.svg';
                  return (
                    <tr key={b._id}>
                      <td>
                        <img
                          src={imgUrl}
                          alt={b.title}
                          className="rounded object-fit-cover border"
                          width="80"
                          height="48"
                          onError={(e) => { e.target.src = '/images/placeholder.svg'; }}
                        />
                      </td>
                      <td>
                        <span className="fw-semibold text-dark d-block">{b.title}</span>
                        {b.subtitle && <span className="text-secondary small">{b.subtitle}</span>}
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border me-1">{b.buttonText || 'View Collection'}</span>
                        <small className="text-secondary font-monospace d-block mt-1">{b.targetUrl}</small>
                      </td>
                      <td className="text-center fw-bold">{b.sortOrder}</td>
                      <td className="text-center">
                        <StatusLabel status={b.isActive} />
                      </td>
                      <td className="text-center">
                        <div className="d-flex justify-content-center gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary p-1 px-2"
                            onClick={() => handleOpenModal(b)}
                            title="Edit Banner"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger p-1 px-2"
                            onClick={() => setDeleteId(b._id)}
                            title="Delete Banner"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Banner Modal */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  {editingBanner ? 'Edit Banner' : 'Create New Banner'}
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseModal} aria-label="Close" />
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Title (Bengali) *</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="যেমন: ঐতিহ্যের ছোঁয়ায় আপনার সৌন্দর্য"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Title (English)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Elegance in Every Thread"
                        value={formData.titleEn}
                        onChange={(e) => setFormData({ ...formData, titleEn: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Subtitle / Badge (Bengali)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="যেমন: বস্ত্রবিলাসের প্রিমিয়াম কালেকশন"
                        value={formData.subtitle}
                        onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Subtitle (English)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Bostrobilash Premium Collection"
                        value={formData.subtitleEn}
                        onChange={(e) => setFormData({ ...formData, subtitleEn: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Desktop Banner Image *</label>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="Image URL or upload a file"
                        value={formData.image}
                        onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      />
                      <label className="btn btn-outline-secondary mb-0 flex-shrink-0 d-flex align-items-center gap-1 cursor-pointer" style={{ height: '46px' }}>
                        <Upload size={16} />
                        <span>{uploadingImage ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="d-none"
                          disabled={uploadingImage}
                          onChange={(e) => handleImageUpload(e, 'image')}
                        />
                      </label>
                    </div>
                    {formData.image && (
                      <div className="border rounded p-1 d-inline-block bg-light">
                        <img
                          src={getImageUrl(formData.image)}
                          alt="Desktop preview"
                          className="rounded object-fit-cover"
                          width="160"
                          height="75"
                        />
                      </div>
                    )}
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Button Text (Bengali)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="কালেকশন দেখুন"
                        value={formData.buttonText}
                        onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Button Text (English)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="View Collection"
                        value={formData.buttonTextEn}
                        onChange={(e) => setFormData({ ...formData, buttonTextEn: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold text-secondary">Target Click URL</label>
                      <input
                        type="text"
                        className="form-control font-monospace"
                        placeholder="/shop or /category/saree"
                        value={formData.targetUrl}
                        onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-6">
                      <label className="form-label small fw-bold text-secondary">Sort Order</label>
                      <input
                        type="number"
                        className="form-control"
                        value={formData.sortOrder}
                        onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value, 10) || 0 })}
                      />
                    </div>
                    <div className="col-6 d-flex align-items-end">
                      <div className="form-check form-switch mb-2">
                        <input
                          type="checkbox"
                          id="bannerActiveSwitch"
                          className="form-check-input"
                          checked={formData.isActive}
                          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        />
                        <label className="form-check-label small fw-bold text-secondary ms-1" htmlFor="bannerActiveSwitch">
                          Active (Visible on Storefront)
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary" onClick={handleCloseModal}>
                    Cancel
                  </button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    className="bb-btn-primary px-4"
                  >
                    {editingBanner ? 'Save Changes' : 'Create Banner'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-body p-4 text-center">
                <h5 className="fw-bold mb-2 text-dark">Delete Banner</h5>
                <p className="text-secondary small mb-4">
                  Are you sure you want to permanently delete this banner?
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setDeleteId(null)}
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
