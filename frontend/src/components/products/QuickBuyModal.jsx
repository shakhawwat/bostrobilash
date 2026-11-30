import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ShoppingCart, Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Price from '../common/Price';
import Button from '../common/Button';
import { getImageUrl } from '../../utils/imageUtils';
import { getLocalized } from '../../utils/localeUtils';
import { formatNumber } from '../../utils/formatters';

export default function QuickBuyModal({
  show,
  onClose,
  product,
  onConfirm,
  initialColor = ''
}) {
  const { t, i18n } = useTranslation();

  const variants = (product?.variants || []).filter((v) => v.isActive !== false);
  const availableSizes = product?.availableSizes || [
    ...new Set(variants.map((v) => v.size).filter(Boolean))
  ];
  const availableColors = product?.availableColors || [
    ...new Set(variants.map((v) => v.color).filter(Boolean))
  ];

  // Helper to find initial best variant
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

  // Initialize selection with first valid variant or available options
  const [selectedSize, setSelectedSize] = useState(() => {
    return initialVariant?.size || availableSizes[0] || '';
  });
  const [selectedColor, setSelectedColor] = useState(() => {
    return initialVariant?.color || initialColor || availableColors[0] || '';
  });
  const [quantity, setQuantity] = useState(1);
  const [errorNotice, setErrorNotice] = useState('');

  // Sync selection whenever modal opens or product changes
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
      setQuantity(1);
      setErrorNotice('');
    }
  }, [show, product?._id, initialColor]);

  // Lock body scroll while modal is active
  useEffect(() => {
    if (!show || !product) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, product, onClose]);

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

  // Find matching variant
  const matchedVariant = variants.find((v) => {
    const sizeMatch = !selectedSize || v.size === selectedSize;
    const colorMatch = !selectedColor || v.color === selectedColor;
    return sizeMatch && colorMatch;
  });

  const availableStock = matchedVariant
    ? Math.max(0, (matchedVariant.availableStock ?? ((matchedVariant.stock || 0) - (matchedVariant.reservedStock || 0))))
    : (product?.totalAvailableStock ?? 0);

  const isOutOfStock = availableStock <= 0;

  // Effective price
  const currentPrice = matchedVariant?.priceOverride || product?.salePrice || product?.regularPrice || 0;
  const currentRegularPrice = product?.salePrice ? product?.regularPrice : null;

  const rawImage = (product?.images && product?.images.length > 0)
    ? product.images[0]
    : (product?.image || '/images/product-placeholder.svg');
  const imageUrl = getImageUrl(rawImage);
  const displayName = product ? getLocalized(product, 'name', i18n.language) : '';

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

  const handleConfirmBuy = () => handleConfirmAction('buy-now');

  if (!show || !product) return null;

  const modalContent = (
    <div
      className="bb-quickbuy-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickbuy-title"
    >
      <div
        className="bb-quickbuy-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bb-quickbuy-header">
          <div className="bb-quickbuy-header-info">
            <img
              src={imageUrl}
              alt={displayName}
              className="bb-quickbuy-thumb"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/images/product-placeholder.svg';
              }}
            />
            <div className="bb-quickbuy-title-group">
              <h3
                id="quickbuy-title"
                className="bb-quickbuy-title"
              >
                {displayName}
              </h3>
              <Price
                poisha={currentPrice}
                regularPoisha={currentRegularPrice}
                size="sm"
              />
            </div>
          </div>

          <button
            type="button"
            className="bb-quickbuy-close-btn"
            onClick={onClose}
            aria-label={t('common.close', 'বন্ধ করুন')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="bb-quickbuy-body">
          {/* Size Selection */}
          {availableSizes.length > 0 && (
            <div className="bb-quickbuy-section">
              <label className="bb-quickbuy-label">
                {t('product.selectSize', 'সাইজ নির্বাচন করুন:')}
              </label>
              <div className="d-flex flex-wrap gap-2">
                {availableSizes.map((sz) => {
                  const isSelected = selectedSize === sz;
                  // Try to find localized size label from variants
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

          {/* Color Selection */}
          {availableColors.length > 0 && (
            <div className="bb-quickbuy-section">
              <label className="bb-quickbuy-label">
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

          {/* Stock Status Badge */}
          <div className="bb-quickbuy-section">
            {isOutOfStock ? (
              <span className="bb-quickbuy-badge-stock bb-quickbuy-badge-out">
                {t('product.outOfStock', 'স্টক শেষ')}
              </span>
            ) : availableStock <= 5 ? (
              <span className="bb-quickbuy-badge-stock bb-quickbuy-badge-limited">
                {i18n.language === 'en' ? `Limited Stock (${formatNumber(availableStock, 'en')} remaining)` : `সীমিত স্টক (মাত্র ${formatNumber(availableStock, 'bn')} টি বাকি)`}
              </span>
            ) : (
              <span className="bb-quickbuy-badge-stock bb-quickbuy-badge-in">
                {i18n.language === 'en' ? `In Stock (${formatNumber(availableStock, 'en')} available)` : `ইন স্টক (${formatNumber(availableStock, 'bn')} টি সহজলভ্য)`}
              </span>
            )}
          </div>

          {/* Quantity Selector */}
          {!isOutOfStock && (
            <div className="bb-quickbuy-section">
              <label className="bb-quickbuy-label">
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

          {/* Error / Notice Display */}
          {errorNotice && (
            <div
              className="alert alert-danger py-2 px-3 mb-3 small"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                color: '#FCA5A5'
              }}
            >
              {errorNotice}
            </div>
          )}
        </div>

        {/* Modal Footer: Balanced Two-Column Action Buttons */}
        <div className="bb-quickbuy-footer">
          <div className="bb-quickbuy-actions">
            <button
              type="button"
              className="bb-quickbuy-btn bb-quickbuy-btn-cart"
              disabled={isOutOfStock}
              onClick={() => handleConfirmAction('cart')}
            >
              <ShoppingCart size={17} />
              <span>{t('product.addToCart', 'ব্যাগে যুক্ত করুন')}</span>
            </button>
            <button
              type="button"
              className="bb-quickbuy-btn bb-quickbuy-btn-buy"
              disabled={isOutOfStock}
              onClick={handleConfirmBuy}
            >
              <ShoppingCart size={17} />
              <span>{isOutOfStock ? t('product.outOfStock', 'স্টক শেষ') : t('product.buyNow', 'এখনই কিনুন')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
