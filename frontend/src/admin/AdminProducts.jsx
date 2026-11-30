import React, { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  Copy,
  Archive,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Upload,
  X,
  Filter,
  Layers,
  Star,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import adminProductService from '../services/adminProductService';
import adminCategoryService from '../services/adminCategoryService';
import adminUploadService from '../services/adminUploadService';
import adminAuthService from '../services/adminAuthService';
import AdminPageHeader from './components/AdminPageHeader';
import StatusLabel from './components/StatusLabel';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import { getImageUrl } from '../utils/imageUtils';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Notifications
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form Data
  const [formData, setFormData] = useState({
    name: '',
    nameEn: '',
    sku: '',
    slug: '',
    categoryId: '',
    productType: 'ready-made',
    fabricType: '',
    fabricTypeEn: '',
    regularPrice: '', // in BDT for input
    salePrice: '',
    purchaseCost: '',
    description: '',
    descriptionEn: '',
    images: [],
    customizationEnabled: false,
    featured: false,
    status: 'active',
    seoTitle: '',
    seoDescription: '',
    variants: [
      { sku: '', size: 'Free Size', sizeEn: 'Free Size', color: '', colorEn: '', stock: 10, priceOverride: '' }
    ]
  });

  // Action Confirmations
  const [actionDialog, setActionDialog] = useState(null); // { type: 'archive'|'duplicate'|'delete', id: string, name: string }
  const [actionLoading, setActionLoading] = useState(false);

  const fetchProducts = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminProductService.getProducts({
        page,
        limit: 10,
        search,
        category: categoryFilter,
        status: statusFilter
      });
      if (res && res.success) {
        setProducts(res.data);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products list.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await adminCategoryService.getCategories();
      if (res && res.success) {
        setCategories(res.data);
      }
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts(1);
  }, [categoryFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchProducts(1);
  };

  const handleOpenModal = (prod = null) => {
    setError(null);
    setSuccessMsg(null);
    if (prod) {
      setEditingProduct(prod);
      setFormData({
        name: prod.name,
        nameEn: prod.nameEn || '',
        sku: prod.sku,
        slug: prod.slug,
        categoryId: prod.categoryId?._id || prod.categoryId || '',
        productType: prod.productType || 'ready-made',
        fabricType: prod.fabricType || '',
        fabricTypeEn: prod.fabricTypeEn || '',
        regularPrice: (prod.regularPrice / 100).toString(),
        salePrice: prod.salePrice ? (prod.salePrice / 100).toString() : '',
        purchaseCost: prod.purchaseCost ? (prod.purchaseCost / 100).toString() : '',
        description: prod.description || '',
        descriptionEn: prod.descriptionEn || '',
        images: prod.images || [],
        customizationEnabled: prod.customizationEnabled || false,
        featured: prod.featured || false,
        status: prod.status || 'active',
        seoTitle: prod.seoTitle || '',
        seoDescription: prod.seoDescription || '',
        variants: prod.variants && prod.variants.length > 0
          ? prod.variants.map((v) => ({
              sku: v.sku,
              size: v.size,
              sizeEn: v.sizeEn || '',
              color: v.color || '',
              colorEn: v.colorEn || '',
              stock: v.stock,
              priceOverride: v.priceOverride ? (v.priceOverride / 100).toString() : ''
            }))
          : [{ sku: '', size: 'Free Size', sizeEn: 'Free Size', color: '', colorEn: '', stock: 10, priceOverride: '' }]
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        nameEn: '',
        sku: '',
        slug: '',
        categoryId: '',
        productType: 'ready-made',
        fabricType: '',
        fabricTypeEn: '',
        regularPrice: '',
        salePrice: '',
        purchaseCost: '',
        description: '',
        descriptionEn: '',
        images: [],
        customizationEnabled: false,
        featured: false,
        status: 'active',
        seoTitle: '',
        seoDescription: '',
        variants: [
          { sku: '', size: 'Free Size', sizeEn: 'Free Size', color: '', colorEn: '', stock: 10, priceOverride: '' }
        ]
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
  };

  const handleImageUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setUploadingImage(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();
      const uploadForm = new FormData();
      for (let i = 0; i < files.length; i++) {
        uploadForm.append('images', files[i]);
      }

      const res = await adminUploadService.uploadImages(uploadForm, csrf.csrfToken, 'products');
      if (res && res.success && res.urls) {
        setFormData((prev) => ({
          ...prev,
          images: [...prev.images, ...res.urls]
        }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSetPrimary = (index) => {
    if (index === 0) return;
    setFormData((prev) => {
      const newImages = [...prev.images];
      const selected = newImages.splice(index, 1)[0];
      newImages.unshift(selected);
      return { ...prev, images: newImages };
    });
  };

  const handleMoveImage = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= formData.images.length) return;
    setFormData((prev) => {
      const newImages = [...prev.images];
      const temp = newImages[index];
      newImages[index] = newImages[targetIndex];
      newImages[targetIndex] = temp;
      return { ...prev, images: newImages };
    });
  };

  const handleReplaceImage = async (index, file) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();
      const uploadForm = new FormData();
      uploadForm.append('images', file);

      const res = await adminUploadService.uploadImages(uploadForm, csrf.csrfToken, 'products');
      if (res && res.success && res.urls && res.urls[0]) {
        setFormData((prev) => {
          const newImages = [...prev.images];
          newImages[index] = res.urls[0];
          return { ...prev, images: newImages };
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Image replacement failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddVariant = () => {
    setFormData((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          sku: `${prev.sku || 'BB'}-V${prev.variants.length + 1}`,
          size: '',
          sizeEn: '',
          color: '',
          colorEn: '',
          stock: 5,
          priceOverride: ''
        }
      ]
    }));
  };

  const handleRemoveVariant = (index) => {
    if (formData.variants.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index)
    }));
  };

  const handleVariantChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.variants];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, variants: updated };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      const csrf = await adminAuthService.getCsrfToken();

      if (!editingProduct && formData.status === 'active' && formData.images.length < 3) {
        setError('At least 3 genuine product images are required to publish a product as Active.');
        setSubmitting(false);
        return;
      }

      if (editingProduct) {
        const res = await adminProductService.updateProduct(editingProduct._id, formData, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg('Product updated successfully.');
        }
      } else {
        const res = await adminProductService.createProduct(formData, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg('New product published successfully.');
        }
      }

      handleCloseModal();
      fetchProducts(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecuteAction = async () => {
    if (!actionDialog || actionLoading) return;
    try {
      setActionLoading(true);
      setError(null);
      setSuccessMsg(null);
      const csrf = await adminAuthService.getCsrfToken();

      if (actionDialog.type === 'archive') {
        const res = await adminProductService.archiveProduct(actionDialog.id, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg(res.message || 'Product archived successfully.');
        }
        setActionDialog(null);
        fetchProducts(pagination.page);
      } else if (actionDialog.type === 'restore') {
        const res = await adminProductService.restoreProduct(actionDialog.id, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg(res.message || 'Product restored successfully.');
        }
        setActionDialog(null);
        fetchProducts(pagination.page);
      } else if (actionDialog.type === 'delete') {
        const res = await adminProductService.deleteProduct(actionDialog.id, csrf.csrfToken);
        if (res && res.success && res.deleted) {
          // Immediately remove the deleted product from local list & decrement total count
          setProducts((prev) => prev.filter((p) => p._id !== actionDialog.id));
          setPagination((prev) => ({
            ...prev,
            total: Math.max(0, prev.total - 1)
          }));
          setSuccessMsg(res.message || 'Product permanently deleted successfully.');
        } else if (res && res.archived) {
          // Guard: never report deletion if the item was only archived
          setSuccessMsg(res.message || 'Product was archived.');
        }
        setActionDialog(null);
        fetchProducts(pagination.page);
      } else if (actionDialog.type === 'duplicate') {
        const res = await adminProductService.duplicateProduct(actionDialog.id, csrf.csrfToken);
        if (res && res.success) {
          setSuccessMsg(res.message || 'Draft copy created successfully.');
        }
        setActionDialog(null);
        fetchProducts(pagination.page);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed.');
      setActionDialog(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusToggle = async (prod) => {
    try {
      setError(null);
      const nextStatus = prod.status === 'active' ? 'draft' : 'active';
      const csrf = await adminAuthService.getCsrfToken();
      const res = await adminProductService.updateProductStatus(prod._id, nextStatus, csrf.csrfToken);
      if (res && res.success) {
        setSuccessMsg(`Product status updated to '${nextStatus}'.`);
        fetchProducts(pagination.page);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Products Management
          </h1>
          <p className="text-secondary small mb-0">
            Manage clothing catalog, stock, pricing, and variants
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
            <span>Add New Product</span>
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

      {/* Filter and Search Bar */}
      <div className="bb-admin-card p-3 p-md-4 mb-4">
        <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
          <div className="col-12 col-md-4">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Search product name or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="col-12 col-md-2 text-md-end text-secondary small">
            Total: <strong className="text-dark">{pagination.total}</strong> products
          </div>
        </form>
      </div>

      {/* Product Table */}
      <div className="bb-admin-card overflow-hidden mb-4">
        {loading ? (
          <div className="py-5 text-center text-secondary">
            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-5 text-secondary">
            <Package size={40} className="mb-2 text-muted d-block mx-auto" />
            <p className="mb-0">No products found matching your filter.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table align-middle bb-admin-table table-hover mb-0">
                <thead>
                  <tr>
                    <th style={{ width: '64px' }}>Image</th>
                    <th>Product Name & SKU</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const imgUrl = p.images && p.images.length > 0 ? getImageUrl(p.images[0]) : '/images/placeholder.svg';
                    return (
                      <tr key={p._id}>
                        <td>
                          <img
                            src={imgUrl}
                            alt={p.name}
                            className="rounded object-fit-cover border"
                            width="48"
                            height="56"
                            onError={(e) => { e.target.src = '/images/placeholder.svg'; }}
                          />
                        </td>
                        <td>
                          <span className="fw-semibold text-dark d-block">{p.name}</span>
                          <span className="text-secondary small font-monospace">SKU: {p.sku}</span>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            {p.categoryId?.name || 'Uncategorized'}
                          </span>
                        </td>
                        <td>
                          <div className="fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                            <Price poisha={p.salePrice || p.regularPrice} />
                          </div>
                          {p.salePrice && (
                            <small className="text-secondary text-decoration-line-through">
                              <Price poisha={p.regularPrice} />
                            </small>
                          )}
                        </td>
                        <td>
                          <StatusLabel status={p.totalStock} type="stock" />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-link p-0 text-decoration-none border-0"
                            onClick={() => handleStatusToggle(p)}
                            title="Click to toggle status"
                          >
                            <StatusLabel status={p.status || 'draft'} />
                          </button>
                        </td>
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-1">
                            <a
                              href={`/product/${p.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-sm btn-outline-secondary p-1 px-2"
                              title="View on store"
                            >
                              <ExternalLink size={16} />
                            </a>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary p-1 px-2"
                              onClick={() => handleOpenModal(p)}
                              title="Edit product"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary p-1 px-2"
                              onClick={() => setActionDialog({ type: 'duplicate', id: p._id, name: p.name })}
                              title="Duplicate draft"
                            >
                              <Copy size={16} />
                            </button>
                            {p.status !== 'archived' ? (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-warning p-1 px-2"
                                onClick={() => setActionDialog({ type: 'archive', id: p._id, name: p.name })}
                                title="Archive product (Hide from store)"
                              >
                                <Archive size={16} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-success p-1 px-2"
                                onClick={() => setActionDialog({ type: 'restore', id: p._id, name: p.name })}
                                title="Restore product to catalog"
                              >
                                <RotateCcw size={16} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger p-1 px-2"
                              onClick={() => setActionDialog({ type: 'delete', id: p._id, name: p.name })}
                              title="Permanently delete product"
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

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center p-3 border-top small bg-light">
                <span className="text-secondary">Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} products)</span>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                    disabled={pagination.page <= 1}
                    onClick={() => fetchProducts(pagination.page - 1)}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => fetchProducts(pagination.page + 1)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-xl modal-dialog-scrollable">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseModal} aria-label="Close" />
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {/* Basic Info */}
                  <div className="row g-3 mb-4">
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold text-secondary">Product Name (Bengali) *</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="e.g. লাল ঢাকাই জামদানি শাড়ি"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold text-secondary">Product Name (English)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Red Dhakai Jamdani Saree"
                        value={formData.nameEn}
                        onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold text-secondary">SKU Code *</label>
                      <input
                        type="text"
                        required
                        className="form-control font-monospace"
                        placeholder="e.g. SAR-JAM-RD01"
                        value={formData.sku}
                        onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                      />
                    </div>

                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold text-secondary">Category *</label>
                      <select
                        className="form-select"
                        required
                        value={formData.categoryId}
                        onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                      >
                        <option value="">— Select Category —</option>
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold text-secondary">Product Type *</label>
                      <select
                        className="form-select"
                        value={formData.productType}
                        onChange={(e) => setFormData({ ...formData, productType: e.target.value })}
                      >
                        <option value="ready-made">Ready-made</option>
                        <option value="unstitched">Unstitched Fabric</option>
                        <option value="custom-made">Custom-made</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold text-secondary">Fabric (Bengali)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="যেমন: ১০০% সুতি"
                        value={formData.fabricType}
                        onChange={(e) => setFormData({ ...formData, fabricType: e.target.value })}
                      />
                    </div>

                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold text-secondary">Fabric (English)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 100% Cotton"
                        value={formData.fabricTypeEn}
                        onChange={(e) => setFormData({ ...formData, fabricTypeEn: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Pricing (BDT) */}
                  <div className="card bg-light border p-3 rounded-3 mb-4">
                    <h6 className="fw-bold mb-3" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                      Pricing Configuration (BDT)
                    </h6>
                    <div className="row g-3">
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-bold text-secondary">Regular Price (BDT) *</label>
                        <input
                          type="number"
                          required
                          min="0"
                          step="0.01"
                          className="form-control"
                          placeholder="e.g. 2500"
                          value={formData.regularPrice}
                          onChange={(e) => setFormData({ ...formData, regularPrice: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-bold text-secondary">Sale / Discount Price (BDT)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          placeholder="Optional (e.g. 2200)"
                          value={formData.salePrice}
                          onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-bold text-secondary">Purchase / Cost Price (BDT)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          placeholder="Internal accounting cost"
                          value={formData.purchaseCost}
                          onChange={(e) => setFormData({ ...formData, purchaseCost: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Images */}
                  <div className="mb-4">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <label className="form-label small fw-bold text-secondary mb-0">Product Images</label>
                      <label className="btn btn-outline-secondary btn-sm mb-0 d-flex align-items-center gap-1 cursor-pointer">
                        <Upload size={14} />
                        <span>{uploadingImage ? 'Uploading...' : 'Upload Images'}</span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          className="d-none"
                          disabled={uploadingImage}
                          onChange={handleImageUpload}
                        />
                      </label>
                    </div>

                    {formData.status === 'active' && formData.images.length < 3 && !editingProduct && (
                      <div className="alert alert-warning py-1 px-2 small mb-2 d-flex align-items-center gap-2">
                        <AlertCircle size={14} />
                        <span>Warning: Publishing directly as Active requires at least 3 genuine images (currently {formData.images.length} added).</span>
                      </div>
                    )}

                    <div className="d-flex align-items-center gap-3 flex-wrap border rounded p-3 bg-light min-h-50">
                      {formData.images.length === 0 ? (
                        <span className="text-secondary small p-2">No product images uploaded yet.</span>
                      ) : (
                        formData.images.map((img, idx) => (
                          <div key={idx} className="position-relative border rounded p-2 bg-white d-flex flex-column align-items-center" style={{ width: '100px' }}>
                            <img
                              src={getImageUrl(img)}
                              alt={`Product ${idx + 1}`}
                              className="rounded object-fit-cover mb-1"
                              width="84"
                              height="100"
                            />
                            
                            {/* Primary Badge */}
                            {idx === 0 ? (
                              <span className="badge bg-success w-100 mb-1" style={{ fontSize: '0.65rem' }}>
                                Primary
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm p-0 w-100 mb-1 d-flex align-items-center justify-content-center gap-1"
                                style={{ fontSize: '0.65rem', height: '20px' }}
                                onClick={() => handleSetPrimary(idx)}
                                title="Set as primary"
                              >
                                <Star size={10} />
                                <span>Make Primary</span>
                              </button>
                            )}

                            {/* Image Actions: Move Left, Replace, Move Right, Delete */}
                            <div className="d-flex align-items-center justify-content-between w-100 gap-1">
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm p-0 flex-grow-1"
                                style={{ height: '22px' }}
                                disabled={idx === 0}
                                onClick={() => handleMoveImage(idx, -1)}
                                title="Move left"
                              >
                                <ChevronLeft size={12} />
                              </button>

                              <label
                                className="btn btn-outline-secondary btn-sm p-0 flex-grow-1 mb-0 d-flex align-items-center justify-content-center cursor-pointer"
                                style={{ height: '22px' }}
                                title="Replace image"
                              >
                                <RefreshCw size={11} />
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  className="d-none"
                                  disabled={uploadingImage}
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      handleReplaceImage(idx, e.target.files[0]);
                                    }
                                  }}
                                />
                              </label>

                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm p-0 flex-grow-1"
                                style={{ height: '22px' }}
                                disabled={idx === formData.images.length - 1}
                                onClick={() => handleMoveImage(idx, 1)}
                                title="Move right"
                              >
                                <ChevronRight size={12} />
                              </button>

                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm p-0 flex-grow-1"
                                style={{ height: '22px' }}
                                onClick={() => handleRemoveImage(idx)}
                                title="Delete image"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Variants (Size & Color & Stock) */}
                  <div className="card bg-light border p-3 rounded-3 mb-4">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <div>
                        <h6 className="fw-bold mb-0" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                          Sizes, Colors & Variant Stock
                        </h6>
                        <small className="text-secondary">Manage distinct stock quantity for each size and color</small>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                        onClick={handleAddVariant}
                      >
                        <Plus size={14} />
                        <span>Add Variant</span>
                      </button>
                    </div>

                    {formData.variants.map((v, i) => (
                      <div key={i} className="row g-2 align-items-center mb-2 p-2 bg-white rounded border">
                        <div className="col-12 col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm font-monospace"
                            placeholder="Variant SKU"
                            value={v.sku}
                            onChange={(e) => handleVariantChange(i, 'sku', e.target.value.toUpperCase())}
                          />
                        </div>
                        <div className="col-6 col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Size (Bengali)"
                            value={v.size}
                            onChange={(e) => handleVariantChange(i, 'size', e.target.value)}
                          />
                        </div>
                        <div className="col-6 col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Size (English)"
                            value={v.sizeEn || ''}
                            onChange={(e) => handleVariantChange(i, 'sizeEn', e.target.value)}
                          />
                        </div>
                        <div className="col-6 col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Color (Bengali)"
                            value={v.color}
                            onChange={(e) => handleVariantChange(i, 'color', e.target.value)}
                          />
                        </div>
                        <div className="col-6 col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Color (English)"
                            value={v.colorEn || ''}
                            onChange={(e) => handleVariantChange(i, 'colorEn', e.target.value)}
                          />
                        </div>
                        <div className="col-8 col-md-1">
                          <input
                            type="number"
                            min="0"
                            className="form-control form-control-sm"
                            placeholder="Stock"
                            value={v.stock}
                            onChange={(e) => handleVariantChange(i, 'stock', parseInt(e.target.value, 10) || 0)}
                          />
                        </div>
                        <div className="col-4 col-md-1 text-end">
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm p-1 px-2"
                            disabled={formData.variants.length <= 1}
                            onClick={() => handleRemoveVariant(i)}
                            title="Remove variant"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Description */}
                  <div className="row g-3 mb-4">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Description (Bengali)</label>
                      <textarea
                        rows="3"
                        className="form-control"
                        placeholder="পোশাকের ফেব্রিক, কাজের ধরন, যত্নের নিয়ম ইত্যাদি..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-secondary">Description (English)</label>
                      <textarea
                        rows="3"
                        className="form-control"
                        placeholder="Fabric composition, care instructions, details..."
                        value={formData.descriptionEn}
                        onChange={(e) => setFormData({ ...formData, descriptionEn: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Status & Options */}
                  <div className="row g-3">
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold text-secondary">Product Status</label>
                      <select
                        className="form-select"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-4 d-flex align-items-center pt-md-4">
                      <div className="form-check form-switch">
                        <input
                          type="checkbox"
                          id="prodFeatured"
                          className="form-check-input"
                          checked={formData.featured}
                          onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                        />
                        <label className="form-check-label small fw-medium ms-1" htmlFor="prodFeatured">
                          Featured on Homepage
                        </label>
                      </div>
                    </div>

                    <div className="col-12 col-md-4 d-flex align-items-center pt-md-4">
                      <div className="form-check form-switch">
                        <input
                          type="checkbox"
                          id="prodCustom"
                          className="form-check-input"
                          checked={formData.customizationEnabled}
                          onChange={(e) => setFormData({ ...formData, customizationEnabled: e.target.checked })}
                        />
                        <label className="form-check-label small fw-medium ms-1" htmlFor="prodCustom">
                          Enable Customization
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
                    {editingProduct ? 'Save Changes' : 'Create Product'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog (Archive / Restore / Delete / Duplicate) */}
      {actionDialog && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content rounded-3 border-0 shadow">
              <div className="modal-body p-4 text-center">
                <h5 className="fw-bold mb-2 text-dark">
                  {actionDialog.type === 'delete'
                    ? 'Permanent Delete'
                    : actionDialog.type === 'archive'
                    ? 'Archive Product'
                    : actionDialog.type === 'restore'
                    ? 'Restore Product'
                    : 'Duplicate Product'}
                </h5>
                <p className="text-secondary small mb-4">
                  {actionDialog.type === 'delete'
                    ? `Are you sure you want to permanently delete '${actionDialog.name}'? This action cannot be undone.`
                    : actionDialog.type === 'archive'
                    ? `Are you sure you want to archive '${actionDialog.name}'? It will be hidden from the storefront.`
                    : actionDialog.type === 'restore'
                    ? `Are you sure you want to restore '${actionDialog.name}' back to the active catalog?`
                    : `Create a new draft copy of '${actionDialog.name}'?`}
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    disabled={actionLoading}
                    onClick={() => setActionDialog(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      actionDialog.type === 'delete'
                        ? 'btn-danger'
                        : actionDialog.type === 'archive'
                        ? 'btn-warning text-dark'
                        : actionDialog.type === 'restore'
                        ? 'btn-success'
                        : 'btn-dark'
                    }`}
                    disabled={actionLoading}
                    onClick={handleExecuteAction}
                  >
                    {actionLoading ? (
                      <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                    ) : null}
                    {actionDialog.type === 'delete'
                      ? 'Permanently Delete'
                      : actionDialog.type === 'archive'
                      ? 'Archive'
                      : actionDialog.type === 'restore'
                      ? 'Restore'
                      : 'Duplicate'}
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
