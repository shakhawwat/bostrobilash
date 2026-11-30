import React, { useState, useEffect } from 'react';
import {
  FolderTree,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Upload,
  X
} from 'lucide-react';
import adminCategoryService from '../services/adminCategoryService';
import adminUploadService from '../services/adminUploadService';
import adminAuthService from '../services/adminAuthService';
import StatusLabel from './components/StatusLabel';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import { getImageUrl } from '../utils/imageUtils';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    nameEn: '',
    slug: '',
    parentId: '',
    description: '',
    descriptionEn: '',
    image: '',
    sortOrder: 0,
    isActive: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delete confirmation
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminCategoryService.getCategories({ search });
      if (res && res.success) {
        setCategories(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [search]);

  const handleOpenModal = (cat = null) => {
    setError(null);
    setSuccessMsg(null);
    if (cat) {
      setEditingCategory(cat);
      setFormData({
        name: cat.name,
        nameEn: cat.nameEn || '',
        slug: cat.slug,
        parentId: cat.parentId?._id || cat.parentId || '',
        description: cat.description || '',
        descriptionEn: cat.descriptionEn || '',
        image: cat.image || '',
        sortOrder: cat.sortOrder || 0,
        isActive: cat.isActive !== false
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: '',
        nameEn: '',
        slug: '',
        parentId: '',
        description: '',
        descriptionEn: '',
        image: '',
        sortOrder: categories.length + 1,
        isActive: true
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingCategory(null);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();
      const uploadForm = new FormData();
      uploadForm.append('images', file);

      const res = await adminUploadService.uploadImages(uploadForm, csrf.csrfToken, 'categories');
      if (res && res.success && res.url) {
        setFormData((prev) => ({ ...prev, image: res.url }));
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

      if (editingCategory) {
        const res = await adminCategoryService.updateCategory(editingCategory._id, formData, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg('Category updated successfully.');
        }
      } else {
        const res = await adminCategoryService.createCategory(formData, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg('Category created successfully.');
        }
      }

      handleCloseModal();
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save category.');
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
      const res = await adminCategoryService.deleteCategory(deleteId, csrf.csrfToken);
      if (res && res.success) {
        setSuccessMsg('Category deleted successfully.');
        setDeleteId(null);
        fetchCategories();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category.');
      setDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Category Management
          </h1>
          <p className="text-secondary small mb-0">
            Organize clothing catalog hierarchy, categories, and subcategories
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="bb-btn-primary d-flex align-items-center gap-2"
            onClick={() => handleOpenModal()}
            style={{ height: '44px' }}
          >
            <Plus size={18} />
            <span>New Category</span>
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

      {/* Filter and Search */}
      <div className="bb-admin-card p-3 p-md-4 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Search category name or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-7 text-md-end text-secondary small">
            Total: <strong className="text-dark">{categories.length}</strong> categories
          </div>
        </div>
      </div>

      {/* Category Table */}
      <div className="bb-admin-card overflow-hidden">
        {loading ? (
          <div className="py-5 text-center text-secondary">
            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-5 text-secondary">
            <FolderTree size={40} className="mb-2 text-muted d-block mx-auto" />
            <p className="mb-0">No categories found.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle bb-admin-table table-hover mb-0">
              <thead>
                <tr>
                  <th style={{ width: '64px' }}>Image</th>
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Parent Category</th>
                  <th className="text-center">Products</th>
                  <th className="text-center">Sort Order</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const imgUrl = cat.image ? getImageUrl(cat.image) : '/images/placeholder.svg';
                  return (
                    <tr key={cat._id}>
                      <td>
                        <img
                          src={imgUrl}
                          alt={cat.name}
                          className="rounded object-fit-cover border"
                          width="44"
                          height="44"
                          onError={(e) => { e.target.src = '/images/placeholder.svg'; }}
                        />
                      </td>
                      <td>
                        <span className="fw-semibold text-dark d-block">{cat.name}</span>
                        {cat.nameEn && <span className="text-secondary small">{cat.nameEn}</span>}
                        {cat.description && (
                          <div className="text-secondary small text-truncate" style={{ maxWidth: '240px' }}>
                            {cat.description}
                          </div>
                        )}
                      </td>
                      <td className="text-secondary font-monospace small">{cat.slug}</td>
                      <td>
                        {cat.parentId ? (
                          <span className="badge bg-light text-dark border">
                            {cat.parentId.name || 'Parent'}
                          </span>
                        ) : (
                          <span className="text-secondary small">— (Main)</span>
                        )}
                      </td>
                      <td className="text-center">
                        <span className="badge bg-light text-dark border">
                          {cat.productCount || 0} items
                        </span>
                      </td>
                      <td className="text-center text-secondary small">{cat.sortOrder}</td>
                      <td className="text-center">
                        <StatusLabel status={cat.isActive} />
                      </td>
                      <td className="text-center">
                        <div className="d-flex justify-content-center gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary p-1 px-2"
                            onClick={() => handleOpenModal(cat)}
                            title="Edit Category"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger p-1 px-2"
                            onClick={() => setDeleteId(cat._id)}
                            title="Delete Category"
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

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  {editingCategory ? 'Edit Category' : 'Create Category'}
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseModal} aria-label="Close" />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Name (Bengali) *</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="e.g. শাড়ি"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Name (English)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Saree"
                        value={formData.nameEn}
                        onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Slug (URL friendly)</label>
                    <input
                      type="text"
                      className="form-control font-monospace small"
                      placeholder="e.g. saree (auto-generated if blank)"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Parent Category</label>
                    <select
                      className="form-select"
                      value={formData.parentId}
                      onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    >
                      <option value="">— None (Top-level Category) —</option>
                      {categories
                        .filter((c) => !editingCategory || c._id !== editingCategory._id)
                        .map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name} ({c.slug})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">Category Image</label>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Image URL or path (e.g. /product/saree.png)"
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
                          onChange={handleImageUpload}
                        />
                      </label>
                    </div>
                    {formData.image && (
                      <div className="border rounded p-1 d-inline-block bg-light">
                        <img
                          src={getImageUrl(formData.image)}
                          alt="Preview"
                          className="rounded object-fit-cover"
                          width="60"
                          height="60"
                        />
                      </div>
                    )}
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Description (Bengali)</label>
                      <textarea
                        rows="2"
                        className="form-control"
                        placeholder="ক্যাটাগরির বিবরণ..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Description (English)</label>
                      <textarea
                        rows="2"
                        className="form-control"
                        placeholder="Category description in English..."
                        value={formData.descriptionEn}
                        onChange={(e) => setFormData({ ...formData, descriptionEn: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-6">
                      <label className="form-label small fw-bold text-secondary">Display Order</label>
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
                          id="catActive"
                          className="form-check-input"
                          checked={formData.isActive}
                          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        />
                        <label className="form-check-label small fw-bold text-secondary ms-1" htmlFor="catActive">
                          Active Status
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
                    {editingCategory ? 'Save Changes' : 'Create Category'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-body p-4 text-center">
                <div className="text-danger mb-3">
                  <Trash2 size={40} className="mx-auto" />
                </div>
                <h5 className="fw-bold mb-2 text-dark">Are you sure?</h5>
                <p className="text-secondary small mb-4">
                  Do you want to delete this category? If it contains products or subcategories, deletion will be blocked for safety.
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
                    {deleting ? 'Deleting...' : 'Yes, Delete'}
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
