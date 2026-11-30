import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import ProductGrid from '../components/products/ProductGrid';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import ErrorState from '../components/common/ErrorState';
import {
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Sparkles,
  Layers,
  Tag,
  Shirt,
  Feather,
  Scissors,
  Palette
} from 'lucide-react';

import productService from '../services/productService';
import categoryService from '../services/categoryService';
import { getLocalized } from '../utils/localeUtils';
import { formatNumber } from '../utils/formatters';

// Map category to a tasteful Lucide outline icon
const getCategoryIcon = (slug) => {
  if (!slug) return LayoutGrid;
  const s = String(slug).toLowerCase();
  if (s.includes('saree') || s.includes('shari')) return Sparkles;
  if (s.includes('three-piece')) return Layers;
  if (s.includes('two-piece')) return Tag;
  if (s.includes('kurti')) return Shirt;
  if (s.includes('abaya') || s.includes('borka')) return Feather;
  if (s.includes('fabric')) return Scissors;
  if (s.includes('orna')) return Feather;
  if (s.includes('handcraft')) return Palette;
  return Shirt;
};

export default function Shop({
  pageTitle = 'সকল পণ্য',
  fixedCategorySlug = null,
  forceOnSale = false,
  forceNewest = false
}) {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const productListRef = useRef(null);

  // Filter states
  const categoryParam = fixedCategorySlug || searchParams.get('category') || '';
  const searchParam = searchParams.get('search') || '';
  const sortParam = forceNewest ? 'newest' : (searchParams.get('sort') || 'newest');
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';
  const sizeParam = searchParams.get('size') || '';
  const colorParam = searchParams.get('color') || '';
  const pageParam = parseInt(searchParams.get('page'), 10) || 1;

  // Data states
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 0 });
  const [categories, setCategories] = useState([]);
  const [totalCategoryCount, setTotalCategoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Available size and color options
  const sizeOptions = ['১২ হাত', 'ফ্রি সাইজ', 'M', 'L', 'XL', '৫২', '৫৪'];
  const colorOptions = ['লাল', 'নীল', 'কালো', 'সাদা', 'মেরুন', 'গোল্ডেন', 'পেস্ট', 'অফ-হোয়াইট'];

  // Fetch categories with real product counts
  useEffect(() => {
    let mounted = true;
    categoryService.getCategories()
      .then((res) => {
        if (mounted && res && res.success) {
          setCategories(res.data);
          if (res.totalCount !== undefined) {
            setTotalCategoryCount(res.totalCount);
          } else {
            const sum = res.data.reduce((acc, c) => acc + (c.productCount || 0), 0);
            setTotalCategoryCount(sum);
          }
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Fetch products whenever search params change
  useEffect(() => {
    const controller = new AbortController();
    const fetchCatalog = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = {
          page: pageParam,
          limit: 12,
          sort: sortParam,
          ...(categoryParam && { category: categoryParam }),
          ...(searchParam && { search: searchParam }),
          ...(minPriceParam && { minPrice: parseInt(minPriceParam, 10) * 100 }), // convert BDT input to poisha
          ...(maxPriceParam && { maxPrice: parseInt(maxPriceParam, 10) * 100 }),
          ...(sizeParam && { size: sizeParam }),
          ...(colorParam && { color: colorParam }),
          ...(forceOnSale && { onSale: 'true' })
        };

        const res = await productService.getProducts(params, controller.signal);
        if (res && res.success) {
          setProducts(res.data);
          setPagination(res.pagination);
        } else {
          throw new Error(t('shop.failedToLoad', 'পণ্য লোড করা সম্ভব হয়নি'));
        }
      } catch (err) {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setError(err.message || t('shop.networkError', 'নেটওয়ার্ক সংযোগে সমস্যা হয়েছে'));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCatalog();
    return () => controller.abort();
  }, [categoryParam, searchParam, sortParam, minPriceParam, maxPriceParam, sizeParam, colorParam, pageParam, forceOnSale, t]);

  // Scroll product list to top on page change
  useEffect(() => {
    if (productListRef.current) {
      productListRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [pageParam]);

  // Update query params helper
  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    next.set('page', '1'); // reset to page 1 on filter change
    setSearchParams(next);
  };

  // Category update handler supporting /category/:slug routes as well as /shop?category=
  const updateCategory = (slug) => {
    if (fixedCategorySlug) {
      if (!slug) {
        navigate('/shop');
      } else {
        navigate(`/category/${slug}`);
      }
    } else {
      updateParam('category', slug);
    }
  };

  const handleClearFilters = () => {
    const next = new URLSearchParams();
    if (fixedCategorySlug) next.set('category', fixedCategorySlug);
    setSearchParams(next);
    setMobileFilterOpen(false);
  };

  const hasActiveFilters = Boolean(
    (!fixedCategorySlug && categoryParam) ||
    minPriceParam ||
    maxPriceParam ||
    sizeParam ||
    colorParam
  );

  return (
    <div className="shop-page">
      <Container className="shop-container">
        {/* Stationary Filter Sidebar + Independently Scrollable Product Grid */}
        <div className="shop-content pt-2">
          {/* Desktop Filter Sidebar (Minimal Settings-style) */}
          <aside className="shop-filter-sidebar d-none d-lg-block">
            <div className="p-3 shop-filter-inner">
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-secondary border-opacity-25">
                <span className="fw-semibold text-white" style={{ fontSize: '0.95rem' }}>{t('shop.filtersTitle', 'ফিল্টারসমূহ')}</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-danger text-decoration-none"
                    onClick={handleClearFilters}
                    style={{ fontSize: '0.8rem' }}
                  >
                    {t('shop.clearFilters', 'মুছে ফেলুন')}
                  </button>
                )}
              </div>

              {/* Minimal Settings-style Category Navigation */}
              {categories.length > 0 && (
                <div className="mb-4">
                  <div className="shop-category-list">
                    <button
                      type="button"
                      className={`shop-category-item ${!categoryParam ? 'active' : ''}`}
                      onClick={() => updateCategory('')}
                    >
                      <span className="shop-category-left">
                        <LayoutGrid size={16} className="shop-category-icon" />
                        <span className="shop-category-name">{t('shop.allCategories', 'সকল ক্যাটাগরি')}</span>
                      </span>
                      <span className="shop-category-badge">
                        {formatNumber(totalCategoryCount, i18n.language)}
                      </span>
                    </button>

                    {categories.map((c) => {
                      const Icon = getCategoryIcon(c.slug);
                      const isActive = categoryParam === c.slug;
                      const catName = getLocalized(c, 'name', i18n.language) || c.name;
                      return (
                        <button
                          key={c._id}
                          type="button"
                          className={`shop-category-item ${isActive ? 'active' : ''}`}
                          onClick={() => updateCategory(c.slug)}
                        >
                          <span className="shop-category-left">
                            <Icon size={16} className="shop-category-icon" />
                            <span className="shop-category-name">{catName}</span>
                          </span>
                          <span className="shop-category-badge">
                            {formatNumber(c.productCount ?? 0, i18n.language)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Price Range Filter (BDT) */}
              <div className="mb-4">
                <h6 className="fw-semibold mb-2 text-white" style={{ fontSize: '0.9rem' }}>{t('shop.priceRange', 'মূল্য সীমা')} (৳)</h6>
                <div className="d-flex align-items-center gap-2">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder={t('shop.minPrice', 'সর্বনিম্ন')}
                    value={minPriceParam}
                    onChange={(e) => updateParam('minPrice', e.target.value)}
                  />
                  <span className="text-muted">-</span>
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder={t('shop.maxPrice', 'সর্বোচ্চ')}
                    value={maxPriceParam}
                    onChange={(e) => updateParam('maxPrice', e.target.value)}
                  />
                </div>
              </div>

              {/* Size Filter */}
              <div className="mb-4">
                <h6 className="fw-semibold mb-2 text-white" style={{ fontSize: '0.9rem' }}>{t('product.size', 'সাইজ')}</h6>
                <div className="d-flex flex-wrap gap-1">
                  {sizeOptions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`btn btn-sm ${sizeParam === s ? 'btn-primary' : 'btn-outline-secondary'}`}
                      style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem' }}
                      onClick={() => updateParam('size', sizeParam === s ? '' : s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Filter */}
              <div className="mb-2">
                <h6 className="fw-semibold mb-2 text-white" style={{ fontSize: '0.9rem' }}>{t('product.color', 'রং')}</h6>
                <div className="d-flex flex-wrap gap-1">
                  {colorOptions.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`btn btn-sm ${colorParam === c ? 'btn-primary' : 'btn-outline-secondary'}`}
                      style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem' }}
                      onClick={() => updateParam('color', colorParam === c ? '' : c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Main Product Area */}
          <main className="shop-product-area">
            {/* Top Controls: Mobile Filter Toggle & Right-Aligned Sorting */}
            <div className="shop-top-controls d-flex justify-content-between align-items-center mb-2">
              {/* Mobile Filter Toggle */}
              <button
                type="button"
                className="btn btn-outline-secondary d-lg-none d-flex align-items-center gap-2"
                onClick={() => setMobileFilterOpen(true)}
                aria-label={t('shop.filterBy', 'ফিল্টার')}
              >
                <Filter size={16} />
                <span>{t('shop.filterBy', 'ফিল্টার')}</span>
                {hasActiveFilters && <span className="badge bg-danger rounded-pill">•</span>}
              </button>

              {/* Sorting Dropdown aligned right */}
              {!forceNewest ? (
                <div className="ms-auto">
                  <select
                    className="form-select form-select-sm shop-sort-select"
                    value={sortParam}
                    onChange={(e) => updateParam('sort', e.target.value)}
                    aria-label={t('shop.sortBy', 'সাজান')}
                  >
                    <option value="newest">{t('shop.sortNewest', 'নতুন কালেকশন')}</option>
                    <option value="price-asc">{t('shop.sortPriceLow', 'দাম: কম থেকে বেশি')}</option>
                    <option value="price-desc">{t('shop.sortPriceHigh', 'দাম: বেশি থেকে কম')}</option>
                    <option value="name-asc">{t('shop.sortName', 'নাম: অ থেকে হ')}</option>
                  </select>
                </div>
              ) : <div className="ms-auto" />}
            </div>
            <div className="shop-product-list" ref={productListRef}>
              {loading ? (
                <Loading text={t('shop.loadingText', 'পণ্য লোড হচ্ছে...')} />
              ) : error ? (
                <ErrorState
                  title={t('shop.failedToLoad', 'পণ্য লোড করা সম্ভব হয়নি')}
                  message={error}
                  onRetry={() => updateParam('page', '1')}
                />
              ) : products.length === 0 ? (
                <div className="text-center py-5 bg-white border rounded-3 p-4">
                  <h5>{t('shop.noProductsFound', 'কোনো পণ্য পাওয়া যায়নি')}</h5>
                  <p className="text-muted small mb-3">
                    {t('shop.noProductsDesc', 'আপনার নির্বাচিত ফিল্টারের সাথে মিলে এমন কোনো পোশাক পাওয়া যায়নি।')}
                  </p>
                  {hasActiveFilters && (
                    <Button variant="outline" size="sm" onClick={handleClearFilters}>
                      {t('shop.clearFilters', 'ফিল্টার মুছে দিন')}
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <ProductGrid products={products} />

                  {/* Pagination */}
                  {pagination.totalPages > 1 && (
                    <div className="d-flex justify-content-center align-items-center gap-2 mt-5 mb-4" aria-label="Pagination">
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        disabled={pagination.page <= 1}
                        onClick={() => updateParam('page', String(pagination.page - 1))}
                        aria-label="Previous Page"
                      >
                        <ChevronLeft size={16} /> {t('shop.prevPage', 'পূর্ববর্তী')}
                      </button>

                      <span className="text-muted small mx-2">
                        {t('shop.page', 'পৃষ্ঠা')} {formatNumber(pagination.page, i18n.language)} / {formatNumber(pagination.totalPages, i18n.language)}
                      </span>

                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => updateParam('page', String(pagination.page + 1))}
                        aria-label="Next Page"
                      >
                        {t('shop.nextPage', 'পরবর্তী')} <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </main>
        </div>
      </Container>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <>
          <div
            className="bb-drawer-backdrop open"
            onClick={() => setMobileFilterOpen(false)}
            aria-hidden="true"
          />
          <div className="bb-drawer open" style={{ zIndex: 1070 }}>
            <div className="bb-drawer-header">
              <span className="fw-bold fs-5" style={{ color: 'var(--color-primary)' }}>{t('shop.filtersTitle', 'ফিল্টারসমূহ')}</span>
              <button
                type="button"
                className="bb-icon-btn"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close"
              >
                <X size={22} />
              </button>
            </div>
            <div className="bb-drawer-body">
              {categories.length > 0 && (
                <div className="mb-4">
                  <h6 className="fw-bold mb-2">{t('product.category', 'ক্যাটাগরি')}</h6>
                  <select
                    className="form-select form-select-sm"
                    value={categoryParam}
                    onChange={(e) => updateCategory(e.target.value)}
                  >
                    <option value="">{t('shop.allCategories', 'সকল ক্যাটাগরি')} ({formatNumber(totalCategoryCount, i18n.language)})</option>
                    {categories.map((c) => {
                      const catName = getLocalized(c, 'name', i18n.language) || c.name;
                      return (
                        <option key={c._id} value={c.slug}>
                          {catName} ({formatNumber(c.productCount ?? 0, i18n.language)})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div className="mb-4">
                <h6 className="fw-bold mb-2">{t('shop.priceRange', 'মূল্য সীমা')} (৳)</h6>
                <div className="d-flex align-items-center gap-2">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder={t('shop.minPrice', 'সর্বনিম্ন')}
                    value={minPriceParam}
                    onChange={(e) => updateParam('minPrice', e.target.value)}
                  />
                  <span>-</span>
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder={t('shop.maxPrice', 'সর্বোচ্চ')}
                    value={maxPriceParam}
                    onChange={(e) => updateParam('maxPrice', e.target.value)}
                  />
                </div>
              </div>

              <div className="mb-4">
                <h6 className="fw-bold mb-2">{t('product.size', 'সাইজ')}</h6>
                <div className="d-flex flex-wrap gap-1">
                  {sizeOptions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`btn btn-sm ${sizeParam === s ? 'btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => updateParam('size', sizeParam === s ? '' : s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <h6 className="fw-bold mb-2">{t('product.color', 'রং')}</h6>
                <div className="d-flex flex-wrap gap-1">
                  {colorOptions.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`btn btn-sm ${colorParam === c ? 'btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => updateParam('color', colorParam === c ? '' : c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="d-flex gap-2 mt-4">
                <Button variant="primary" className="w-100" onClick={() => setMobileFilterOpen(false)}>
                  {t('shop.applyFilters', 'ফিল্টার প্রয়োগ করুন')}
                </Button>
                {hasActiveFilters && (
                  <Button variant="outline" onClick={handleClearFilters}>
                    {t('shop.clearFilters', 'মুছুন')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
