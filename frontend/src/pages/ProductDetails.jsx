import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import ErrorState from '../components/common/ErrorState';
import ProductCard from '../components/products/ProductCard';
import {
  ShoppingBag,
  Zap,
  Heart,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Truck,
  ShieldCheck,
  Check,
  AlertCircle
} from 'lucide-react';
import { getImageUrl } from '../utils/imageUtils';
import { getLocalized, useDocumentTitle } from '../utils/localeUtils';
import { formatNumber } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import productService from '../services/productService';
import { trackViewContent, trackAddToCart } from '../services/trackingService';

export default function ProductDetails() {
  // All Hooks declared at the top unconditionally (React Rules of Hooks)
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Selected variant attributes
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [actionNotice, setActionNotice] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Related products
  const [relatedProducts, setRelatedProducts] = useState([]);

  // Mobile swipe refs
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  // Load product details
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setActionNotice('');
    setSelectedImageIndex(0);

    // Ensure immediate top scroll when product slug changes
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;

    productService
      .getProductBySlug(slug)
      .then((res) => {
        if (mounted) {
          if (res && res.success && res.data) {
            const prod = res.data;
            setProduct(prod);
            trackViewContent(prod);

            // Initialize default variant selection
            if (prod.variants && prod.variants.length > 0) {
              const firstVariant = prod.variants[0];
              setSelectedSize(firstVariant.size || null);
              setSelectedColor(firstVariant.color || null);
            }

            // Fetch related products from the same category
            const categoryId = prod.categoryId?._id || prod.categoryId;
            if (categoryId) {
              productService
                .getProducts({ category: categoryId, limit: 4 })
                .then((catRes) => {
                  if (mounted && catRes?.data) {
                    const list = Array.isArray(catRes.data)
                      ? catRes.data
                      : catRes.data.products || [];
                    setRelatedProducts(list.filter((p) => p.slug !== slug).slice(0, 4));
                  }
                })
                .catch(() => {});
            }
          } else {
            setError('পণ্যটি পাওয়া যায়নি');
          }
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(
            err.response?.status === 404
              ? 'পণ্যটি পাওয়া যায়নি'
              : 'তথ্য লোড করতে সমস্যা হয়েছে'
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  // Gallery Navigation Handlers
  const handlePrevImage = useCallback((e) => {
    if (e) e.stopPropagation();
    if (!product?.images?.length) return;
    setSelectedImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
  }, [product]);

  const handleNextImage = useCallback((e) => {
    if (e) e.stopPropagation();
    if (!product?.images?.length) return;
    setSelectedImageIndex((prev) => (prev + 1) % product.images.length);
  }, [product]);

  // Mobile Swipe Handlers
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 45) {
      handleNextImage();
    } else if (diff < -45) {
      handlePrevImage();
    }
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!lightboxOpen) return;
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') handlePrevImage();
      if (e.key === 'ArrowRight') handleNextImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, handlePrevImage, handleNextImage]);

  // Loading State
  if (loading) {
    return (
      <Container className="py-5">
        <Loading text="পণ্যের বিবরণ লোড হচ্ছে..." />
      </Container>
    );
  }

  // Error / Missing Product State
  if (error || !product) {
    return (
      <Container className="py-5">
        <ErrorState
          title="পণ্যটি খুঁজে পাওয়া যায়নি"
          message={error || 'অনুরোধকৃত পোশাকটি এই মুহূর্তে সহজলভ্য নয়।'}
          onRetry={() => window.location.reload()}
        />
      </Container>
    );
  }

  // Find active variant matching selected size and color
  const matchedVariant = product.variants?.find((v) => {
    const sizeMatch = !selectedSize || v.size === selectedSize;
    const colorMatch = !selectedColor || v.color === selectedColor;
    return sizeMatch && colorMatch;
  });

  // Effective price calculations
  const currentPrice = matchedVariant?.priceOverride || product.salePrice || product.regularPrice || 0;
  const currentRegularPrice = product.salePrice ? product.regularPrice : null;

  // Available stock calculation
  const availableStock = matchedVariant
    ? (matchedVariant.availableStock ?? matchedVariant.stock ?? 0)
    : (product.totalAvailableStock ?? (product.stock || 0));

  const isOutOfStock = Boolean(
    (product.totalAvailableStock !== undefined && product.totalAvailableStock <= 0) ||
    (matchedVariant && availableStock <= 0)
  );

  const handleSizeSelect = (sz) => {
    setSelectedSize(sz);
    setActionNotice('');
    if (product?.variants?.length > 0) {
      const hasCombo = product.variants.some((v) => v.size === sz && v.color === selectedColor && v.isActive !== false);
      if (!hasCombo) {
        const altVariant = product.variants.find((v) => v.size === sz && (v.stock > 0 || (v.availableStock || 0) > 0) && v.isActive !== false)
          || product.variants.find((v) => v.size === sz && v.isActive !== false);
        if (altVariant && altVariant.color) {
          setSelectedColor(altVariant.color);
        }
      }
    }
  };

  const handleColorSelect = (col) => {
    setSelectedColor(col);
    setActionNotice('');
    if (product?.variants?.length > 0) {
      const hasCombo = product.variants.some((v) => v.color === col && v.size === selectedSize && v.isActive !== false);
      if (!hasCombo) {
        const altVariant = product.variants.find((v) => v.color === col && (v.stock > 0 || (v.availableStock || 0) > 0) && v.isActive !== false)
          || product.variants.find((v) => v.color === col && v.isActive !== false);
        if (altVariant && altVariant.size) {
          setSelectedSize(altVariant.size);
        }
      }
    }
  };

  // Images handling: genuine photos with placeholder fallback
  const rawImages = (product.images && product.images.length > 0)
    ? product.images
    : ['/images/product-placeholder.svg'];

  const images = rawImages.map(getImageUrl);
  const currentActiveImage = images[selectedImageIndex] || images[0];

  const isFabric = product.sellingUnit === 'meter' || product.sellingUnit === 'yard';
  const qtyStep = isFabric ? 0.5 : 1;
  const minQty = isFabric ? 0.5 : 1;

  const isWishlisted = isInWishlist(product._id || product.id);
  const displayName = getLocalized(product, 'name', i18n.language);
  const displayCategory = getLocalized(product.categoryId, 'name', i18n.language) || product.categoryId?.name || '';
  const displayDesc = getLocalized(product, 'description', i18n.language) || product.description || '';
  const displayFabric = getLocalized(product, 'fabricType', i18n.language) || product.fabricType || '';

  const handleAddToCart = () => {
    if (product.availableSizes?.length > 0 && !selectedSize) {
      setActionNotice(t('product.selectSize', 'অনুগ্রহ করে একটি সাইজ নির্বাচন করুন।'));
      return;
    }
    if (product.availableColors?.length > 0 && !selectedColor) {
      setActionNotice(t('product.selectColor', 'অনুগ্রহ করে একটি রং নির্বাচন করুন।'));
      return;
    }
    if (!matchedVariant && product.variants?.length > 0) {
      setActionNotice(t('quickBuy.selectSizeColorWarning', 'অনুগ্রহ করে সাইজ বা কালার নির্বাচন করুন।'));
      return;
    }
    if (isOutOfStock || availableStock <= 0) {
      setActionNotice(t('product.outOfStock', 'পণ্যটি এই মুহূর্তে স্টকে নেই।'));
      return;
    }
    const variant = matchedVariant || (product.variants && product.variants[0]) || { _id: product._id, stock: availableStock };
    addToCart(product, variant, quantity);
    trackAddToCart(product, variant, quantity);
    setActionNotice(t('product.addedToCartSuccess', 'পণ্যটি সফলভাবে শপিং ব্যাগে যুক্ত হয়েছে!'));
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleBuyNow = () => {
    // 1. Validate size selection if sizes exist
    if (product.availableSizes?.length > 0 && !selectedSize) {
      setActionNotice(t('product.selectSize', 'অনুগ্রহ করে একটি সাইজ নির্বাচন করুন।'));
      return;
    }

    // 2. Validate color selection if colors exist
    if (product.availableColors?.length > 0 && !selectedColor) {
      setActionNotice(t('product.selectColor', 'অনুগ্রহ করে একটি রং নির্বাচন করুন।'));
      return;
    }

    // 3. Validate matched variant
    if (!matchedVariant && product.variants?.length > 0) {
      setActionNotice(t('quickBuy.selectSizeColorWarning', 'অনুগ্রহ করে সাইজ বা কালার নির্বাচন করুন।'));
      return;
    }

    // 4. Validate stock & quantity
    if (isOutOfStock || availableStock <= 0) {
      setActionNotice(t('product.outOfStock', 'পণ্যটি এই মুহূর্তে স্টকে নেই।'));
      return;
    }

    const qty = Math.max(minQty, parseFloat(quantity) || minQty);
    if (qty > availableStock) {
      setActionNotice(t('product.stockLimitAlert', { count: formatNumber(availableStock, i18n.language), defaultValue: `দুঃখিত, সর্বোচ্চ ${availableStock} টি পণ্য স্টকে রয়েছে।` }));
      return;
    }

    // 5. Build direct buy item with actual pricing
    const variant = matchedVariant || (product.variants && product.variants[0]) || {
      _id: product._id,
      stock: availableStock
    };
    const variantId = variant._id || variant.id;
    const productId = product._id || product.id;

    const buyNowItem = {
      productId,
      variantId,
      title: displayName || product.name || product.title,
      slug: product.slug,
      sku: variant.sku || product.sku,
      size: getLocalized(variant, 'size', i18n.language) || selectedSize || variant.size || '',
      color: getLocalized(variant, 'color', i18n.language) || selectedColor || variant.color || '',
      unitPrice: currentPrice,
      quantity: qty,
      image: currentActiveImage || (product.images && product.images[0]) || '',
      availableStock
    };

    try {
      sessionStorage.setItem('bb_buy_now_item', JSON.stringify(buyNowItem));
    } catch {}

    navigate('/checkout', { state: { buyNowItem } });
  };

  return (
    <div className="pt-2 pb-4 bb-product-details-page">
      <Container>
        <div className="row g-4 g-lg-5">
          {/* Left Column: Product Image Gallery */}
          <div className="col-12 col-md-6">
            {/* Large Main Product Image */}
            <div
              className="position-relative rounded-3 overflow-hidden mb-3"
              style={{
                aspectRatio: '3 / 4',
                backgroundColor: 'var(--store-card, #202020)',
                border: '1px solid var(--store-border, #454545)'
              }}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <img
                src={currentActiveImage}
                alt={product.name}
                className="w-100 h-100 object-fit-cover"
                style={{ cursor: 'zoom-in', transition: 'opacity 200ms ease' }}
                onClick={() => setLightboxOpen(true)}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/images/product-placeholder.svg';
                }}
              />

              {/* Click to Enlarge Button */}
              <button
                type="button"
                className="btn btn-sm position-absolute top-0 end-0 m-3 p-2 rounded-circle"
                style={{
                  backgroundColor: 'rgba(18, 18, 18, 0.75)',
                  color: 'var(--store-text, #FFFFFF)',
                  border: '1px solid var(--store-border, #454545)',
                  backdropFilter: 'blur(8px)',
                  zIndex: 3
                }}
                onClick={() => setLightboxOpen(true)}
                title="বড় করে দেখুন"
                aria-label="ছবি বড় করে দেখুন"
              >
                <Maximize2 size={16} />
              </button>

              {/* Prev / Next Image Overlay Controls */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="btn btn-sm position-absolute top-50 start-0 translate-middle-y ms-2 p-2 rounded-circle"
                    style={{
                      backgroundColor: 'rgba(18, 18, 18, 0.75)',
                      color: 'var(--store-text, #FFFFFF)',
                      border: '1px solid var(--store-border, #454545)',
                      backdropFilter: 'blur(8px)',
                      zIndex: 3
                    }}
                    onClick={handlePrevImage}
                    title="পূর্ববর্তী ছবি"
                    aria-label="পূর্ববর্তী ছবি"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm position-absolute top-50 end-0 translate-middle-y me-2 p-2 rounded-circle"
                    style={{
                      backgroundColor: 'rgba(18, 18, 18, 0.75)',
                      color: 'var(--store-text, #FFFFFF)',
                      border: '1px solid var(--store-border, #454545)',
                      backdropFilter: 'blur(8px)',
                      zIndex: 3
                    }}
                    onClick={handleNextImage}
                    title="পরবর্তী ছবি"
                    aria-label="পরবর্তী ছবি"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* Three Clickable Thumbnails Beneath Main Image (Supports 3+ slots) */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {images.map((img, idx) => {
                const isSelected = selectedImageIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    className="btn p-0 rounded-2 overflow-hidden position-relative"
                    style={{
                      width: '76px',
                      height: '96px',
                      backgroundColor: 'var(--store-card, #202020)',
                      border: isSelected
                        ? '2px solid var(--store-accent, #D9C29A)'
                        : '1px solid var(--store-border, #454545)',
                      transition: 'border-color 150ms ease, transform 150ms ease',
                      transform: isSelected ? 'scale(1.02)' : 'none'
                    }}
                    onClick={() => setSelectedImageIndex(idx)}
                    aria-label={`ছবি ${idx + 1}`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} দৃশ্য ${idx + 1}`}
                      className="w-100 h-100 object-fit-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/product-placeholder.svg';
                      }}
                    />
                    {isSelected && (
                      <div
                        className="position-absolute bottom-0 start-0 end-0 py-0 text-center"
                        style={{
                          backgroundColor: 'var(--store-accent, #D9C29A)',
                          height: '3px'
                        }}
                      />
                    )}
                  </button>
                );
              })}

              {/* Slot indicators if product has fewer than 3 images */}
              {images.length < 3 &&
                Array.from({ length: 3 - images.length }).map((_, slotIdx) => (
                  <div
                    key={`slot-${slotIdx}`}
                    className="rounded-2 d-flex flex-column align-items-center justify-content-center text-center p-1"
                    style={{
                      width: '76px',
                      height: '96px',
                      backgroundColor: 'rgba(255, 255, 255, 0.02)',
                      border: '1px dashed var(--store-border, #454545)',
                      color: 'var(--store-text-muted, #A3A3A3)'
                    }}
                    title="অতিরিক্ত ছবি যুক্ত করা হয়নি"
                  >
                    <span style={{ fontSize: '0.65rem' }}>ভিউ {images.length + slotIdx + 1}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Right Column: Product Info & Purchase Actions */}
          <div className="col-12 col-md-6">
            {product.categoryId && (
              <Link
                to={`/category/${product.categoryId.slug}`}
                className="text-decoration-none small text-uppercase fw-semibold mb-1 d-inline-block"
                style={{ color: 'var(--store-accent, #D9C29A)' }}
              >
                {displayCategory}
              </Link>
            )}

            <h1 className="h3 fw-bold mb-2" style={{ color: 'var(--store-heading, #FFFFFF)' }}>
              {displayName}
            </h1>

            <p className="small mb-3" style={{ color: 'var(--store-text-muted, #A3A3A3)' }}>
              {t('product.sku', 'SKU')}: <span className="font-monospace text-light">{matchedVariant?.sku || product.sku}</span>
            </p>

            {/* Price Display */}
            <div className="mb-3 d-flex align-items-baseline gap-3 flex-wrap">
              <Price poisha={currentPrice} regularPoisha={currentRegularPrice} size="lg" />
              {currentRegularPrice && currentRegularPrice > currentPrice && (
                <span
                  className="badge px-2 py-1"
                  style={{
                    backgroundColor: 'rgba(217, 194, 154, 0.18)',
                    color: 'var(--store-accent, #D9C29A)',
                    border: '1px solid var(--store-accent, #D9C29A)',
                    fontSize: '0.8rem'
                  }}
                >
                  {formatNumber(Math.round(((currentRegularPrice - currentPrice) / currentRegularPrice) * 100), i18n.language)}% {t('product.discount', 'ছাড়')}
                </span>
              )}
            </div>

            {/* Stock Availability */}
            <div className="mb-3">
              {isOutOfStock ? (
                <span className="badge bg-danger-subtle text-danger px-2 py-1">
                  {t('product.outOfStock', 'স্টক শেষ')}
                </span>
              ) : availableStock <= 5 ? (
                <span
                  className="badge px-2 py-1"
                  style={{
                    backgroundColor: 'rgba(252, 211, 77, 0.18)',
                    color: 'var(--store-warning, #FCD34D)',
                    border: '1px solid rgba(252, 211, 77, 0.35)'
                  }}
                >
                  {i18n.language === 'en'
                    ? `Limited Stock (${formatNumber(availableStock, i18n.language)} left)`
                    : `সীমিত স্টক (মাত্র ${formatNumber(availableStock, i18n.language)} টি বাকি)`}
                </span>
              ) : (
                <span
                  className="badge px-2 py-1"
                  style={{
                    backgroundColor: 'rgba(134, 239, 172, 0.18)',
                    color: 'var(--store-success, #86EFAC)',
                    border: '1px solid rgba(134, 239, 172, 0.35)'
                  }}
                >
                  {i18n.language === 'en'
                    ? `In Stock (${formatNumber(availableStock, i18n.language)} available)`
                    : `ইন স্টক (${formatNumber(availableStock, i18n.language)} টি সহজলভ্য)`}
                </span>
              )}
            </div>

            <hr className="my-3" style={{ borderColor: 'var(--store-border, #454545)' }} />

            {/* Size Selector */}
            {product.availableSizes && product.availableSizes.length > 0 && (
              <div className="mb-3">
                <label className="form-label fw-semibold mb-2" style={{ color: 'var(--store-text, #F5F5F5)' }}>
                  {t('product.selectSize', 'সাইজ নির্বাচন করুন')}:
                </label>
                <div className="d-flex flex-wrap gap-2">
                  {product.availableSizes.map((sz, idx) => {
                    const isSelected = selectedSize === sz;
                    const displaySz = (i18n.language === 'en' && product.availableSizesEn && product.availableSizesEn[idx])
                      ? product.availableSizesEn[idx]
                      : sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => handleSizeSelect(sz)}
                      >
                        {displaySz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Color Selector */}
            {product.availableColors && product.availableColors.length > 0 && (
              <div className="mb-3">
                <label className="form-label fw-semibold mb-2" style={{ color: 'var(--store-text, #F5F5F5)' }}>
                  {t('product.color', 'রং')}:
                </label>
                <div className="d-flex flex-wrap gap-2">
                  {product.availableColors.map((col, idx) => {
                    const isSelected = selectedColor === col;
                    const displayCol = (i18n.language === 'en' && product.availableColorsEn && product.availableColorsEn[idx])
                      ? product.availableColorsEn[idx]
                      : col;
                    return (
                      <button
                        key={col}
                        type="button"
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => handleColorSelect(col)}
                      >
                        {displayCol}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Fabric Details */}
            {displayFabric && (
              <p className="small mb-3" style={{ color: 'var(--store-text-secondary, #D4D4D4)' }}>
                <strong style={{ color: 'var(--store-heading, #FFFFFF)' }}>{t('product.fabric', 'ফ্যাব্রিক')}:</strong> {displayFabric}
              </p>
            )}

            {/* Quantity Selector */}
            <div className="mb-4">
              <label className="form-label fw-semibold mb-2" style={{ color: 'var(--store-text, #F5F5F5)' }}>
                {t('product.quantity', 'পরিমাণ')} ({product.sellingUnit === 'piece' ? (i18n.language === 'en' ? 'Piece' : 'পিস') : product.sellingUnit}):
              </label>
              <div className="d-flex align-items-center gap-2" style={{ maxWidth: '160px' }}>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setQuantity((prev) => Math.max(minQty, Number((prev - qtyStep).toFixed(1))))}
                  disabled={quantity <= minQty}
                >
                  -
                </button>
                <input
                  type="number"
                  step={qtyStep}
                  min={minQty}
                  className="form-control form-control-sm text-center"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(minQty, parseFloat(e.target.value) || minQty))}
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setQuantity((prev) => Number((prev + qtyStep).toFixed(1)))}
                  disabled={isOutOfStock}
                >
                  +
                </button>
              </div>
            </div>

            {/* Action Buttons: Add to Cart & Buy Now & Wishlist */}
            <div className="d-flex gap-2 align-items-stretch mb-3">
              <Button
                variant="outline"
                size="lg"
                className="flex-fill bb-btn-add-to-cart"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                icon={<ShoppingBag size={20} />}
              >
                {t('product.addToCart', 'ব্যাগে যুক্ত করুন')}
              </Button>

              <Button
                variant="buy-now"
                size="lg"
                className="flex-fill bb-btn-buy-now"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                icon={<Zap size={20} />}
              >
                {t('product.buyNow', 'এখনই কিনুন')}
              </Button>

              <Button
                variant="outline-secondary"
                size="lg"
                className="px-3 d-flex align-items-center justify-content-center flex-shrink-0"
                onClick={() => toggleWishlist(product)}
                title={t('product.addToWishlist', 'পছন্দের তালিকায় রাখুন')}
                aria-label={t('product.addToWishlist', 'পছন্দের তালিকায় রাখুন')}
              >
                <Heart
                  size={20}
                  className={isWishlisted ? 'text-danger fill-danger' : ''}
                  fill={isWishlisted ? '#dc2626' : 'none'}
                />
              </Button>
            </div>

            {actionNotice && (
              <div
                className="alert py-2 small d-flex align-items-center gap-2 mb-3"
                style={
                  actionNotice.includes('অনুগ্রহ করে') ||
                  actionNotice.includes('দুঃখিত') ||
                  actionNotice.includes('স্টকে নেই') ||
                  actionNotice.includes('Please') ||
                  actionNotice.includes('Sorry') ||
                  actionNotice.includes('out of stock')
                    ? {
                        backgroundColor: 'rgba(252, 211, 77, 0.15)',
                        color: 'var(--store-warning, #FCD34D)',
                        border: '1px solid rgba(252, 211, 77, 0.3)'
                      }
                    : {
                        backgroundColor: 'rgba(134, 239, 172, 0.15)',
                        color: 'var(--store-success, #86EFAC)',
                        border: '1px solid rgba(134, 239, 172, 0.3)'
                      }
                }
                role="status"
              >
                {actionNotice.includes('অনুগ্রহ করে') ||
                actionNotice.includes('দুঃখিত') ||
                actionNotice.includes('স্টকে নেই') ||
                actionNotice.includes('Please') ||
                actionNotice.includes('Sorry') ||
                actionNotice.includes('out of stock') ? (
                  <AlertCircle size={16} />
                ) : (
                  <Check size={16} />
                )}
                <span>{actionNotice}</span>
              </div>
            )}

            {/* Cash on Delivery & Trust Badges */}
            <div
              className="p-3 rounded-2 mt-3 mb-4"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--store-border, #454545)'
              }}
            >
              <div className="d-flex align-items-center gap-2 mb-2" style={{ color: 'var(--store-accent, #D9C29A)' }}>
                <ShieldCheck size={18} />
                <span className="fw-semibold small">{t('product.codBadge', 'ক্যাশ অন ডেলিভারি (COD) প্রযোজ্য')}</span>
              </div>
              <p className="small mb-0" style={{ color: 'var(--store-text-muted, #A3A3A3)' }}>
                {i18n.language === 'en'
                  ? 'Inspect the package upon delivery and pay cash. Fast and secure delivery across Bangladesh.'
                  : 'পণ্য হাতে পেয়ে চেক করে মূল্য পরিশোধ করার সুযোগ। সারাদেশে দ্রুত ও নিরাপদ হোম ডেলিভারি।'}
              </p>
            </div>

            {/* Product Description */}
            <div className="mt-4 pt-3 border-top" style={{ borderColor: 'var(--store-border, #454545)' }}>
              <h5 className="fw-bold mb-2" style={{ color: 'var(--store-heading, #FFFFFF)' }}>
                {t('product.description', 'পণ্যের বিবরণ')}
              </h5>
              <p style={{ color: 'var(--store-text-secondary, #D4D4D4)', lineHeight: '1.8' }}>
                {displayDesc || (i18n.language === 'en' ? 'Product description will be updated soon.' : 'এই পোশাকের বিস্তারিত বর্ণনা শীঘ্রই হালনাগাদ করা হবে।')}
              </p>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="mt-5 pt-4 border-top" style={{ borderColor: 'var(--store-border, #454545)' }}>
            <h4 className="fw-bold mb-4 text-center" style={{ color: 'var(--store-heading, #FFFFFF)' }}>
              {t('sections.relatedProducts', 'সম্পর্কিত অন্যান্য পোশাক')}
            </h4>
            <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3 g-md-4">
              {relatedProducts.map((relProd) => (
                <div key={relProd._id || relProd.id} className="col d-flex align-items-stretch">
                  <ProductCard product={relProd} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lightbox Modal (Click to Enlarge) */}
        {lightboxOpen && (
          <div
            className="position-fixed inset-0 top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center p-3"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.92)',
              zIndex: 9999,
              backdropFilter: 'blur(10px)'
            }}
            onClick={() => setLightboxOpen(false)}
          >
            {/* Close button */}
            <button
              type="button"
              className="btn btn-sm position-absolute top-0 end-0 m-4 p-2 rounded-circle"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}
              onClick={() => setLightboxOpen(false)}
              aria-label="বন্ধ করুন"
            >
              <X size={24} />
            </button>

            {/* Prev Button */}
            {images.length > 1 && (
              <button
                type="button"
                className="btn position-absolute top-50 start-0 translate-middle-y ms-3 p-3 rounded-circle"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  border: 'none'
                }}
                onClick={handlePrevImage}
                aria-label="পূর্ববর্তী"
              >
                <ChevronLeft size={28} />
              </button>
            )}

            {/* Main Lightbox Image */}
            <div
              className="d-flex align-items-center justify-content-center"
              style={{ maxWidth: '85vw', maxHeight: '75vh' }}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={currentActiveImage}
                alt={product.name}
                className="img-fluid rounded-3 shadow-lg"
                style={{ maxHeight: '75vh', maxWidth: '85vw', objectFit: 'contain' }}
              />
            </div>

            {/* Next Button */}
            {images.length > 1 && (
              <button
                type="button"
                className="btn position-absolute top-50 end-0 translate-middle-y me-3 p-3 rounded-circle"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  border: 'none'
                }}
                onClick={handleNextImage}
                aria-label="পরবর্তী"
              >
                <ChevronRight size={28} />
              </button>
            )}

            {/* Lightbox Thumbnails */}
            {images.length > 1 && (
              <div
                className="d-flex align-items-center gap-2 mt-3 p-2 rounded-pill"
                style={{
                  backgroundColor: 'rgba(18, 18, 18, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.15)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn p-0 rounded-circle overflow-hidden"
                    style={{
                      width: '42px',
                      height: '42px',
                      border:
                        selectedImageIndex === idx
                          ? '2px solid var(--store-accent, #D9C29A)'
                          : '1px solid rgba(255, 255, 255, 0.2)'
                    }}
                    onClick={() => setSelectedImageIndex(idx)}
                  >
                    <img src={img} alt="" className="w-100 h-100 object-fit-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </Container>
    </div>
  );
}
