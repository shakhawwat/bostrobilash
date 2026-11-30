import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Zap, Minus, Plus, ExternalLink, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Price from '../common/Price';
import Button from '../common/Button';
import { getImageUrl } from '../../utils/imageUtils';
import { getLocalized } from '../../utils/localeUtils';
import { formatNumber } from '../../utils/formatters';

export default function ProductQuickView({
  show,
  onClose,
  product,
  onConfirm,
  initialColor = ''
}) {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === 'en';

  const variants = (product?.variants || []).filter((v) => v.isActive !== false);
  const availableSizes = product?.availableSizes || [
    ...new Set(variants.map((v) => v.size).filter(Boolean))
  ];
  const availableColors = product?.availableColors || [
    ...new Set(variants.map((v) => v.color).filter(Boolean))
  ];

  // Images gallery list
  const galleryImages = (product?.images && product.images.length > 0)
    ? product.images
    : (product?.image ? [product.image] : ['/images/product-placeholder.svg']);

  // Initial variant resolution
  const getInitialVariant = () => {
    if (!variants || variants.length === 0) return null;
    if (initialColor) {
      const match = variants.find(
        (v) => v.color === initialColor && (v.stock > 0 || (v.availableStock || 0) > 0)
      ) || variants.find((v) => v.color === initialColor);
      if (match) return match;
    }
    return variants.find((v) => v.stock > 0 || (v.availableStock || 0) > 0) || variants[0];
  };

  const initialVariant = getInitialVariant();

  // State
  const [selectedSize, setSelectedSize] = useState(() => initialVariant?.size || availableSizes[0] || '');
  const [selectedColor, setSelectedColor] = useState(() => initialVariant?.color || initialColor || availableColors[0] || '');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [errorNotice, setErrorNotice] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Sync state on product change or modal open
  useEffect(() => {
    if (show && product) {
      const initVar = getInitialVariant();
      if (initVar) {
        setSelectedSize(initVar.size || '');
        setSelectedColor(initVar.color || '');
      } else {
        setSelectedSize(availableSizes[0] || '');
        setSelectedColor(initialColor || availableColors[0] || '');
      }
      setActiveImageIndex(0);
      setQuantity(1);
      setErrorNotice('');
      setAddedFeedback(false);
    }
  }, [show, product?._id, initialColor]);

  // Lock body scroll on open
  useEffect(() => {
    if (!show || !product) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, product, onClose]);

  // Variant matching
  const matchedVariant = variants.find((v) => {
    const sizeMatch = !selectedSize || v.size === selectedSize;
    const colorMatch = !selectedColor || v.color === selectedColor;
    return sizeMatch && colorMatch;
  });

  const availableStock = matchedVariant
    ? Math.max(0, (matchedVariant.availableStock ?? ((matchedVariant.stock || 0) - (matchedVariant.reservedStock || 0))))
    : (product?.totalAvailableStock ?? (product?.stock || 0));

  const isOutOfStock = availableStock <= 0;

  // Effective price
  const currentPrice = matchedVariant?.priceOverride || product?.salePrice || product?.regularPrice || 0;
  const currentRegularPrice = product?.salePrice ? product?.regularPrice : null;
  const displayName = product ? (getLocalized(product, 'name', i18n.language) || product.name || '') : '';
  const currentImage = galleryImages[activeImageIndex] || galleryImages[0] || '/images/product-placeholder.svg';
  const imageUrl = getImageUrl(currentImage);
  const productUrl = `/product/${product?.slug || ''}`;

  const handleSizeClick = (sz) => {
    setSelectedSize(sz);
    setErrorNotice('');
    if (variants.length > 0) {
      const hasCombo = variants.some((v) => v.size === sz && v.color === selectedColor);
      if (!hasCombo) {
        const altVariant = variants.find((v) => v.size === sz && (v.stock > 0 || (v.availableStock || 0) > 0))
          || variants.find((v) => v.size === sz);
        if (altVariant && altVariant.color) {
          setSelectedColor(altVariant.color);
        }
      }
    }
  };

  const handleColorClick = (col) => {
    setSelectedColor(col);
    setErrorNotice('');
    if (variants.length > 0) {
      const hasCombo = variants.some((v) => v.color === col && v.size === selectedSize);
      if (!hasCombo) {
        const altVariant = variants.find((v) => v.color === col && (v.stock > 0 || (v.availableStock || 0) > 0))
          || variants.find((v) => v.color === col);
        if (altVariant && altVariant.size) {
          setSelectedSize(altVariant.size);
        }
      }
    }
  };

  const handleDecreaseQty = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
      setErrorNotice('');
    }
  };

  const handleIncreaseQty = () => {
    if (quantity < availableStock) {
      setQuantity((prev) => prev + 1);
      setErrorNotice('');
    } else {
      setErrorNotice(t('product.maxStockReached', 'সর্বোচ্চ স্টক সংখ্যা অতিক্রম করেছে'));
    }
  };

  const handleConfirmAction = (action = 'buy-now') => {
    if (!product) return;
    if (availableSizes.length > 0 && !selectedSize) {
      setErrorNotice(t('product.selectSize', 'অনুগ্রহ করে সাইজ নির্বাচন করুন।'));
      return;
    }
    if (availableColors.length > 0 && !selectedColor) {
      setErrorNotice(t('product.selectColor', 'অনুগ্রহ করে রং নির্বাচন করুন।'));
      return;
    }
    if (!matchedVariant && variants.length > 0) {
      setErrorNotice(t('quickBuy.selectSizeColorWarning', 'নির্বাচিত সাইজ ও রঙের কম্বিনেশনটি স্টকে নেই।'));
      return;
    }
    if (isOutOfStock) {
      setErrorNotice(t('product.outOfStock', 'পণ্যটির স্টক শেষ হয়ে গেছে।'));
      return;
    }

    if (action === 'cart') {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1600);
    }

    onConfirm({
      variant: matchedVariant || {
        _id: product._id,
        priceOverride: currentPrice,
        availableStock,
        stock: availableStock,
        size: selectedSize,
        sizeEn: getLocalized(matchedVariant, 'size', 'en') || selectedSize,
        color: selectedColor,
        colorEn: getLocalized(matchedVariant, 'color', 'en') || selectedColor,
        sku: product.sku
      },
      quantity,
      action
    });
  };

  if (!show || !product) return null;

  const modalContent = (
    <div
      className="bb-quickview-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickview-title"
    >
      <div
        className="bb-quickview-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          className="bb-quickview-close-btn"
          onClick={onClose}
          aria-label={t('common.close', 'বন্ধ করুন')}
          title={isEn ? 'Close' : 'বন্ধ করুন'}
        >
          <X size={20} />
        </button>

        <div className="bb-quickview-grid">
          {/* Left Column: Image Gallery */}
          <div className="bb-quickview-gallery">
            <div className="bb-quickview-main-img-box">
              <img
                src={imageUrl}
                alt={displayName}
                className="bb-quickview-main-img"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/images/product-placeholder.svg';
                }}
              />
            </div>

            {/* Thumbnail Navigation */}
            {galleryImages.length > 1 && (
              <div className="bb-quickview-thumbs" role="tablist">
                {galleryImages.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`bb-quickview-thumb-btn ${i === activeImageIndex ? 'active' : ''}`}
                    onClick={() => setActiveImageIndex(i)}
                    aria-label={`${displayName} thumbnail ${i + 1}`}
                  >
                    <img
                      src={getImageUrl(img)}
                      alt={`Thumbnail ${i + 1}`}
                      className="bb-quickview-thumb-img"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Product Details & Shopping Actions */}
          <div className="bb-quickview-info">
            {product.categoryName && (
              <span className="bb-quickview-category">{product.categoryName}</span>
            )}

            <h2 id="quickview-title" className="bb-quickview-title">
              {displayName}
            </h2>

            {/* Price Row */}
            <div className="bb-quickview-price-row">
              <Price
                poisha={currentPrice}
                regularPoisha={currentRegularPrice}
                size="lg"
              />
            </div>

            {/* Stock Availability Badge */}
            <div className="mb-3">
              {isOutOfStock ? (
                <span className="badge px-2.5 py-1 bb-badge-out-of-stock">
                  {t('product.outOfStock', 'স্টক শেষ')}
                </span>
              ) : availableStock <= 5 ? (
                <span className="badge px-2.5 py-1 bb-badge-limited-stock">
                  {isEn ? `Limited Stock (${formatNumber(availableStock, 'en')} remaining)` : `সীমিত স্টক (মাত্র ${formatNumber(availableStock, 'bn')} টি বাকি)`}
                </span>
              ) : (
                <span className="badge px-2.5 py-1 bb-badge-in-stock">
                  {isEn ? `In Stock (${formatNumber(availableStock, 'en')} available)` : `ইন স্টক (${formatNumber(availableStock, 'bn')} টি সহজলভ্য)`}
                </span>
              )}
            </div>

            {/* Size Selector */}
            {availableSizes.length > 0 && (
              <div className="mb-3">
                <label className="d-block small mb-1.5 fw-semibold" style={{ color: '#D4D4D4' }}>
                  {t('product.selectSize', 'সাইজ নির্বাচন করুন:')}
                </label>
                <div className="d-flex flex-wrap gap-2">
                  {availableSizes.map((sz) => {
                    const isSelected = selectedSize === sz;
                    const variantObj = variants.find((v) => v.size === sz);
                    const displaySize = getLocalized(variantObj, 'size', i18n.language) || sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        className={`bb-variant-pill ${isSelected ? 'active' : ''}`}
                        onClick={() => handleSizeClick(sz)}
                      >
                        {displaySize}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Color Selector */}
            {availableColors.length > 0 && (
              <div className="mb-3">
                <label className="d-block small mb-1.5 fw-semibold" style={{ color: '#D4D4D4' }}>
                  {t('product.selectColor', 'রং নির্বাচন করুন:')}
                </label>
                <div className="d-flex flex-wrap gap-2">
                  {availableColors.map((col) => {
                    const isSelected = selectedColor === col;
                    const variantObj = variants.find((v) => v.color === col);
                    const displayColor = getLocalized(variantObj, 'color', i18n.language) || col;
                    return (
                      <button
                        key={col}
                        type="button"
                        className={`bb-variant-pill ${isSelected ? 'active' : ''}`}
                        onClick={() => handleColorClick(col)}
                      >
                        {displayColor}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            {!isOutOfStock && (
              <div className="mb-3">
                <label className="d-block small mb-1.5 fw-semibold" style={{ color: '#D4D4D4' }}>
                  {t('product.quantity', 'পরিমাণ:')}
                </label>
                <div className="bb-qty-box">
                  <button
                    type="button"
                    className="bb-qty-btn"
                    onClick={handleDecreaseQty}
                    disabled={quantity <= 1}
                    aria-label="কমান"
                  >
                    <Minus size={15} />
                  </button>
                  <span className="bb-qty-display">{formatNumber(quantity, i18n.language)}</span>
                  <button
                    type="button"
                    className="bb-qty-btn"
                    onClick={handleIncreaseQty}
                    disabled={quantity >= availableStock}
                    aria-label="বাড়ান"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {errorNotice && (
              <div className="alert alert-danger py-2 px-3 mb-3 small" style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.3)', color: '#FCA5A5' }}>
                {errorNotice}
              </div>
            )}

            {/* Action Buttons: Add to Bag & Buy Now */}
            <div className="d-flex align-items-center gap-2 mt-4 pt-1">
              <Button
                variant="outline"
                size="md"
                className="flex-fill d-flex align-items-center justify-content-center gap-2"
                disabled={isOutOfStock}
                onClick={() => handleConfirmAction('cart')}
                icon={addedFeedback ? <Check size={17} /> : <ShoppingBag size={17} />}
              >
                {addedFeedback ? t('product.addedToCartSuccess', 'যুক্ত হয়েছে!') : t('product.addToCart', 'ব্যাগে যুক্ত করুন')}
              </Button>
              <Button
                variant="buy-now"
                size="md"
                className="flex-fill bb-card-buy-now-btn d-flex align-items-center justify-content-center gap-2"
                disabled={isOutOfStock}
                onClick={() => handleConfirmAction('buy-now')}
                icon={<Zap size={17} />}
              >
                {isOutOfStock ? t('product.outOfStock', 'স্টক শেষ') : t('product.buyNow', 'এখনই কিনুন')}
              </Button>
            </div>

            {/* View Full Product Link */}
            <div className="mt-3 text-center">
              <Link
                to={productUrl}
                className="bb-quickview-full-link small d-inline-flex align-items-center gap-1.5"
                onClick={onClose}
              >
                {isEn ? 'View Complete Details' : 'সম্পূর্ণ বিবরণ দেখুন'} <ExternalLink size={13} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
