import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../../utils/imageUtils';

/**
 * BrandLogo component.
 * Displays the original Bostrobilash 3D logo from /brand/3D Logo.png,
 * preserving colors, transparency, and natural aspect ratio.
 */
export default function BrandLogo({ size = 'md', showTagline = false }) {
  const [useSecondary, setUseSecondary] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Responsive height map preserving 1.56 aspect ratio
  const sizeMap = {
    sm: { height: '36px', titleSize: '1.25rem', subtitleSize: '0.75rem' },
    md: { height: '46px', titleSize: '1.65rem', subtitleSize: '0.825rem' },
    lg: { height: '58px', titleSize: '2.1rem', subtitleSize: '0.95rem' }
  };

  const currentSize = sizeMap[size] || sizeMap.md;
  const primaryLogoSrc = getImageUrl('/brand/logo.png');
  const secondaryLogoSrc = getImageUrl('/brand/3D Logo.png');

  const handleImageError = () => {
    if (!useSecondary) {
      setUseSecondary(true);
    } else {
      setImageError(true);
    }
  };

  return (
    <Link
      to="/"
      className="d-inline-flex flex-column text-decoration-none"
      style={{ lineHeight: 1.2 }}
      aria-label="বস্ত্রবিলাস হোম"
    >
      {!imageError ? (
        <img
          src={useSecondary ? secondaryLogoSrc : primaryLogoSrc}
          alt="বস্ত্রবিলাস"
          style={{
            height: currentSize.height,
            width: 'auto',
            maxWidth: '100%',
            objectFit: 'contain',
            display: 'block'
          }}
          onError={handleImageError}
        />
      ) : (
        <div className="d-flex flex-column align-items-start">
          <span
            className="fw-bold"
            style={{
              fontFamily: 'var(--font-bangla)',
              color: 'var(--color-primary)',
              fontSize: currentSize.titleSize,
              letterSpacing: '0.01em'
            }}
          >
            বস্ত্রবিলাস
          </span>
          {showTagline && (
            <span
              style={{
                fontFamily: 'var(--font-bangla)',
                color: 'var(--color-secondary)',
                fontSize: currentSize.subtitleSize,
                marginTop: '2px'
              }}
            >
              আভিজাত্যের প্রতিটি বুনন
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
