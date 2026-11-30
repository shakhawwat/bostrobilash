import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../../utils/formatters';

export default function Price({
  poisha,
  regularPoisha = null,
  size = 'md',
  className = '',
  price
}) {
  const { t, i18n } = useTranslation();
  const effectivePoisha = poisha !== undefined ? poisha : price;

  if (!effectivePoisha || effectivePoisha === 0) {
    return (
      <span className="text-muted fw-medium small">
        {t('product.contactForPrice', 'মূল্য জানতে যোগাযোগ করুন')}
      </span>
    );
  }

  const currentFormatted = formatPrice(effectivePoisha, i18n.language);
  const hasDiscount = regularPoisha && regularPoisha > effectivePoisha;
  const regularFormatted = hasDiscount ? formatPrice(regularPoisha, i18n.language) : null;

  const discountPercent = hasDiscount
    ? Math.round(((regularPoisha - poisha) / regularPoisha) * 100)
    : null;

  return (
    <div className={`bb-price-container ${className}`}>
      <span
        className="bb-price-current"
        style={{ fontSize: size === 'lg' ? '1.5rem' : size === 'sm' ? '1.05rem' : '1.25rem' }}
      >
        {currentFormatted}
      </span>
      {hasDiscount && (
        <>
          <span className="bb-price-original">{regularFormatted}</span>
          {discountPercent > 0 && (
            <span className="bb-price-badge">
              -{discountPercent}%
            </span>
          )}
        </>
      )}
    </div>
  );
}
