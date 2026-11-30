import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Eye, ShoppingBag, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getImageUrl } from '../../utils/imageUtils';
import { getLocalized } from '../../utils/localeUtils';
import { formatPrice, formatNumber } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import productService from '../../services/productService';
import QuickBuyModal from './QuickBuyModal';
import ProductQuickView from './ProductQuickView';

// Shared module-level cache for full product details (variants, sizes, colors)
const productDetailCache = new Map();

// Known color name mappings for clean fallback rendering
const COLOR_NAME_MAP = {
  red: '#B91C1C',
  লাল: '#B91C1C',
  blue: '#1D4ED8',
  নীল: '#1D4ED8',
  green: '#15803D',
  সবুজ: '#15803D',
  maroon: '#650D23',
  মেরুন: '#650D23',
  black: '#000000',
  কালো: '#000000',
  white: '#FFFFFF',
  সাদা: '#FFFFFF',
  'off-white': '#FAF8F5',
  'অফ-হোয়াইট': '#FAF8F5',
  golden: '#C49B55',
  সোনালী: '#C49B55',
  গোল্ডেন: '#C49B55',
  pink: '#DB2777',
  গোলাপি: '#DB2777',
  yellow: '#EAB308',
  হলুদ: '#EAB308',
  purple: '#9333EA',
  বেগুনী: '#9333EA',
  paste: '#99F6E4',
  পেস্ট: '#99F6E4',
  beige: '#D6D3D1',
  বেইজ: '#D6D3D1',
  lavender: '#C084FC',
  ল্যাভেন্ডার: '#C084FC',
  charcoal: '#374151',
  চারকোল: '#374151'
};

export default function ProductCard({ product }) {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const navigate = useNavigate();
  const { toggleWishlist, isInWishlist, addToCart } = useCart();

  const [imageLoaded, setImageLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalProduct, setModalProduct] = useState(null);
  const [showQuickView, setShowQuickView] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedVariantImage, setSelectedVariantImage] = useState(null);
  const [cachedData, setCachedData] = useState(() => (product?.slug ? productDetailCache.get(product.slug) || null : null));

  if (!product) return null;

  const {
    slug,
    regularPrice,
    salePrice,
    stock
  } = product;

  // Background fetch of product variant details if not already passed or cached
  useEffect(() => {
    if (product.variants && product.variants.length > 0) return;
    if (!slug) return;
    if (productDetailCache.has(slug)) {
      setCachedData(productDetailCache.get(slug));
      return;
    }

    let isMounted = true;
    productService.getProductBySlug(slug)
      .then((res) => {
        if (isMounted && res && res.data) {
          productDetailCache.set(slug, res.data);
          setCachedData(res.data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [slug, product.variants]);

  const isWishlisted = isInWishlist(product._id || product.id);
  const displayName = getLocalized(product, 'name', i18n.language) || product.name || '';
  const categoryName = getLocalized(product.categoryId, 'name', i18n.language) || product.categoryName || '';

  // Pricing & genuine discount calculation
  const hasDiscount = Boolean(regularPrice && salePrice && regularPrice > salePrice);
  const discountPercent = hasDiscount
    ? Math.round(((regularPrice - salePrice) / regularPrice) * 100)
    : 0;

  // Stock status
  const isCardOutOfStock = Boolean(
    (stock !== undefined && stock <= 0) ||
    (product.totalAvailableStock !== undefined && product.totalAvailableStock <= 0)
  );

  // Available valid color variants
  const colorVariants = useMemo(() => {
    const list = product.variants || cachedData?.variants || [];
    if (!list || list.length === 0) return [];

    const map = new Map();
    for (const v of list) {
      if (v.isActive !== false && v.color && v.color.trim()) {
        const trimmed = v.color.trim();
        if (!map.has(trimmed)) {
          const hex = v.colorCode || COLOR_NAME_MAP[trimmed.toLowerCase()] || null;
          map.set(trimmed, {
            color: trimmed,
            colorEn: v.colorEn?.trim() || trimmed,
            colorCode: hex,
            image: v.image || null,
            stock: v.stock
          });
        }
      }
    }
    return Array.from(map.values());
  }, [product.variants, cachedData?.variants]);

  // Image source handling
  const rawImage = selectedVariantImage || (
    product.images && product.images.length > 0
      ? product.images[0]
      : (product.image || '/images/product-placeholder.svg')
  );
  const imageUrl = getImageUrl(rawImage);
  const productUrl = `/product/${slug || ''}`;

  // Wishlist toggle handler
  const handleWishlistToggle = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  }, [product, toggleWishlist]);

  // Color swatch selection handler
  const handleColorSelect = useCallback((e, col) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedColor(col.color);
    if (col.image) {
      setSelectedVariantImage(col.image);
    }
  }, []);

  // Quick Cart click handler
  const handleQuickCartClick = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (isCardOutOfStock) return;

    setLoading(true);
    try {
      let fullProduct = product;
      if (!fullProduct.variants || fullProduct.variants.length === 0) {
        if (cachedData) {
          fullProduct = cachedData;
        } else if (productDetailCache.has(slug)) {
          fullProduct = productDetailCache.get(slug);
        } else {
          const res = await productService.getProductBySlug(slug);
          if (res && res.data) {
            fullProduct = res.data;
            productDetailCache.set(slug, fullProduct);
            setCachedData(fullProduct);
          }
        }
      }

      const activeVariants = (fullProduct.variants || []).filter((v) => v.isActive !== false);
      const hasMultipleVariants = activeVariants.length > 1;
      const requiresOptions = activeVariants.some((v) => (v.size && v.size.trim()) || (v.color && v.color.trim()));

      // If product has options to choose from, open QuickBuyModal
      if (hasMultipleVariants || requiresOptions) {
        setModalProduct(fullProduct);
        setShowModal(true);
      } else {
        // Direct Add to Cart for single variant / no option product
        const defaultVariant = activeVariants[0] || {};
        const availableStock = defaultVariant.availableStock ?? (
          defaultVariant.stock !== undefined
            ? Math.max(0, defaultVariant.stock - (defaultVariant.reservedStock || 0))
            : 1
        );

        if (availableStock <= 0) return;

        addToCart(fullProduct, defaultVariant, 1);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1800);
      }
    } catch (err) {
      console.error('Quick cart click error:', err);
      // Fallback: add with existing product data without disruptive navigation
      try {
        addToCart(product, {}, 1);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1800);
      } catch {}
    } finally {
      setLoading(false);
    }
  }, [isCardOutOfStock, product, cachedData, slug, addToCart, navigate, productUrl]);

  // Quick Preview handler
  const handleQuickPreviewClick = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();

    let fullProduct = product;
    if (!fullProduct.variants || fullProduct.variants.length === 0) {
      if (cachedData) {
        fullProduct = cachedData;
      } else if (productDetailCache.has(slug)) {
        fullProduct = productDetailCache.get(slug);
      } else {
        try {
          const res = await productService.getProductBySlug(slug);
          if (res && res.data) {
            fullProduct = res.data;
            productDetailCache.set(slug, fullProduct);
            setCachedData(fullProduct);
          }
        } catch {}
      }
    }

    setQuickViewProduct(fullProduct);
    setShowQuickView(true);
  }, [product, cachedData, slug]);

  // Modal confirmation handler (supports both Add to Cart and Buy Now)
  const handleModalConfirm = useCallback(({ variant, quantity, action = 'buy-now' }) => {
    setShowModal(false);
    setShowQuickView(false);
    const targetProduct = modalProduct || quickViewProduct || product;
    if (!targetProduct) return;

    if (action === 'cart') {
      addToCart(targetProduct, variant, quantity);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
      return;
    }

    // Direct Buy Now checkout flow
    const unitPrice = variant.priceOverride || targetProduct.salePrice || targetProduct.regularPrice || 0;
    const availableStock = variant.availableStock ?? (
      variant.stock !== undefined
        ? Math.max(0, variant.stock - (variant.reservedStock || 0))
        : 1
    );

    const buyNowItem = {
      productId: targetProduct._id || targetProduct.id,
      variantId: variant._id || variant.id,
      title: getLocalized(targetProduct, 'name', i18n.language) || targetProduct.name,
      slug: targetProduct.slug,
      sku: variant.sku || targetProduct.sku,
      size: getLocalized(variant, 'size', i18n.language) || '',
      color: getLocalized(variant, 'color', i18n.language) || '',
      unitPrice,
      quantity,
      image: imageUrl,
      availableStock
    };

    try {
      sessionStorage.setItem('bb_buy_now_item', JSON.stringify(buyNowItem));
    } catch {}

    navigate('/checkout', { state: { buyNowItem } });
  }, [modalProduct, quickViewProduct, product, addToCart, i18n.language, imageUrl, navigate]);

  return (
    <div className="bb-product-card">
      {/* 1. Portrait 3:4 Image Container */}
      <div className="bb-product-img-box">
        <Link to={productUrl} aria-label={displayName} className="bb-product-img-link">
          <img
            src={imageUrl}
            alt={displayName}
            loading="lazy"
            className={`bb-product-img ${imageLoaded ? 'loaded' : ''}`}
            onLoad={() => setImageLoaded(true)}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = '/images/product-placeholder.svg';
            }}
          />
        </Link>

        {/* Dynamic Discount Badge (Top-Left) */}
        {hasDiscount && discountPercent > 0 && !isCardOutOfStock && (
          <span
            className="bb-product-discount-badge"
            aria-label={isEn ? `${discountPercent}% discount` : `${formatNumber(discountPercent, 'bn')}% ছাড়`}
          >
            {isEn ? `-${discountPercent}%` : `${formatNumber(discountPercent, 'bn')}% ছাড়`}
          </span>
        )}

        {/* Out of Stock Badge (Top-Left override) */}
        {isCardOutOfStock && (
          <span className="bb-product-stock-badge">
            {t('product.outOfStock', 'স্টক শেষ')}
          </span>
        )}

        {/* Color Swatches (Top-Right of Image) */}
        {colorVariants.length > 0 && (
          <div
            className="bb-product-swatches"
            role="group"
            aria-label={t('product.color', 'রং')}
          >
            {colorVariants.map((col) => {
              const isSelected = selectedColor === col.color;
              const colLabel = isEn ? col.colorEn : col.color;
              return (
                <button
                  key={col.color}
                  type="button"
                  className={`bb-product-swatch ${isSelected ? 'active' : ''}`}
                  style={{
                    backgroundColor: col.colorCode || '#888888'
                  }}
                  onClick={(e) => handleColorSelect(e, col)}
                  title={colLabel}
                  aria-label={colLabel}
                  aria-pressed={isSelected}
                />
              );
            })}
          </div>
        )}

        {/* Action Toolbar: Heart, Eye, Bag (Bottom of Image) */}
        <div
          className="bb-product-action-toolbar"
          role="toolbar"
          aria-label={t('product.actions', 'পণ্য সংক্রান্ত অ্যাকশন')}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {/* 1. Heart — Favorite / Wishlist */}
          <button
            type="button"
            className={`bb-card-action-btn bb-action-wishlist ${isWishlisted ? 'active' : ''}`}
            onClick={handleWishlistToggle}
            aria-label={
              isWishlisted
                ? t('product.removedFromWishlist', 'পছন্দের তালিকা থেকে সরান')
                : t('product.addedToWishlistSuccess', 'পছন্দের তালিকায় যোগ করুন')
            }
            title={
              isWishlisted
                ? (isEn ? 'Remove from Wishlist' : 'পছন্দের তালিকা থেকে সরান')
                : (isEn ? 'Add to Wishlist' : 'পছন্দের তালিকায় যোগ করুন')
            }
          >
            <Heart
              size={17}
              fill={isWishlisted ? '#EF4444' : 'none'}
              stroke={isWishlisted ? '#EF4444' : '#D9C29A'}
              strokeWidth={2}
            />
          </button>

          {/* 2. Eye — Quick Preview */}
          <button
            type="button"
            className="bb-card-action-btn bb-action-quickview"
            onClick={handleQuickPreviewClick}
            aria-label={t('product.quickPreview', 'কুইক প্রিভিউ')}
            title={isEn ? 'Quick Preview' : 'কুইক প্রিভিউ'}
          >
            <Eye size={17} stroke="#D9C29A" strokeWidth={2} />
          </button>

          {/* 3. Shopping Bag — Add to Bag */}
          <button
            type="button"
            className={`bb-card-action-btn bb-action-cart ${justAdded ? 'added' : ''}`}
            disabled={isCardOutOfStock || loading}
            onClick={handleQuickCartClick}
            aria-label={
              isCardOutOfStock
                ? t('product.outOfStock', 'স্টক শেষ')
                : justAdded
                ? t('product.addedToCartSuccess', 'পণ্যটি ব্যাগে যুক্ত হয়েছে!')
                : t('product.addToCart', 'ব্যাগে যুক্ত করুন')
            }
            title={
              isCardOutOfStock
                ? (isEn ? 'Out of Stock' : 'স্টক শেষ')
                : justAdded
                ? (isEn ? 'Added to Bag' : 'যুক্ত হয়েছে')
                : (isEn ? 'Add to Bag' : 'ব্যাগে যোগ করুন')
            }
          >
            {justAdded ? (
              <Check size={17} stroke="#10B981" strokeWidth={2.6} />
            ) : (
              <ShoppingBag size={17} stroke="#D9C29A" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {/* 2. Compact Product Information Panel */}
      <div className="bb-product-body">
        {categoryName && (
          <span className="bb-product-category">{categoryName}</span>
        )}

        <Link to={productUrl} className="bb-product-title" title={displayName}>
          {displayName}
        </Link>

        {/* 3. Pricing Row */}
        <div className="bb-product-footer">
          <div className="bb-product-price-col">
            <div className="d-flex align-items-baseline gap-2 flex-wrap">
              <span className="bb-product-sale-price">
                {formatPrice(salePrice || regularPrice, i18n.language)}
              </span>
              {hasDiscount && (
                <span className="bb-product-reg-price">
                  {formatPrice(regularPrice, i18n.language)}
                </span>
              )}
            </div>
            {stock !== undefined && stock <= 5 && stock > 0 && !isCardOutOfStock && (
              <span className="bb-product-stock-alert">
                {isEn ? `Only ${stock} left` : `মাত্র ${formatNumber(stock, 'bn')}টি বাকি`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4. Quick Buy / Add to Bag Modal */}
      <QuickBuyModal
        show={showModal}
        onClose={() => setShowModal(false)}
        product={modalProduct}
        onConfirm={handleModalConfirm}
        initialColor={selectedColor || ''}
      />

      {/* 5. Product Quick Preview Modal */}
      <ProductQuickView
        show={showQuickView}
        onClose={() => setShowQuickView(false)}
        product={quickViewProduct}
        onConfirm={handleModalConfirm}
        initialColor={selectedColor || ''}
      />
    </div>
  );
}
