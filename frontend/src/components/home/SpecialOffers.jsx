import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import ProductCard from '../products/ProductCard';
import Button from '../common/Button';

export default function SpecialOffers({ products = [] }) {
  const { t } = useTranslation();
  // Render ONLY products with valid sale prices strictly lower than regular prices
  const discountedProducts = useMemo(() => {
    return (products || []).filter(
      (p) => p.salePrice && p.regularPrice && p.salePrice < p.regularPrice
    );
  }, [products]);

  // Responsive items per view: Desktop 4, Tablet 3, Mobile 2
  const getItemsPerView = useCallback(() => {
    if (typeof window === 'undefined') return 4;
    const w = window.innerWidth;
    if (w >= 992) return 4;
    if (w >= 768) return 3;
    return 2;
  }, []);

  const [itemsPerView, setItemsPerView] = useState(getItemsPerView);
  const totalProducts = discountedProducts.length;
  const showControls = totalProducts > itemsPerView;

  // Track window resizing
  useEffect(() => {
    const handleResize = () => {
      const next = getItemsPerView();
      setItemsPerView(next);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [getItemsPerView]);

  // Construct infinite looping slides with clones when sufficient products exist
  const slides = useMemo(() => {
    if (!showControls) {
      return discountedProducts.map((p, idx) => ({
        ...p,
        _slideKey: `offer-orig-${p._id || p.id || idx}`
      }));
    }

    const clonesBefore = discountedProducts.slice(-itemsPerView).map((p, idx) => ({
      ...p,
      _slideKey: `offer-before-${p._id || p.id || idx}-${idx}`
    }));

    const middle = discountedProducts.map((p, idx) => ({
      ...p,
      _slideKey: `offer-orig-${p._id || p.id || idx}`
    }));

    const clonesAfter = discountedProducts.slice(0, itemsPerView).map((p, idx) => ({
      ...p,
      _slideKey: `offer-after-${p._id || p.id || idx}-${idx}`
    }));

    return [...clonesBefore, ...middle, ...clonesAfter];
  }, [discountedProducts, showControls, itemsPerView]);

  // Initial index points to the first original product (offset by itemsPerView)
  const [currentIndex, setCurrentIndex] = useState(() => (showControls ? itemsPerView : 0));
  const [withTransition, setWithTransition] = useState(true);
  const isAnimatingRef = useRef(false);

  // Reset index when itemsPerView changes
  useEffect(() => {
    if (showControls) {
      setWithTransition(false);
      setCurrentIndex(itemsPerView);
    } else {
      setWithTransition(false);
      setCurrentIndex(0);
    }
  }, [itemsPerView, showControls]);

  // Re-enable smooth transition after instant reset
  useEffect(() => {
    if (!withTransition) {
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
        });
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [withTransition]);

  // Navigation handlers
  const handleNext = useCallback(() => {
    if (isAnimatingRef.current || !showControls) return;
    isAnimatingRef.current = true;
    setWithTransition(true);
    setCurrentIndex((prev) => prev + 1);
  }, [showControls]);

  const handlePrev = useCallback(() => {
    if (isAnimatingRef.current || !showControls) return;
    isAnimatingRef.current = true;
    setWithTransition(true);
    setCurrentIndex((prev) => prev - 1);
  }, [showControls]);

  // Seamless jump on transition completion
  const handleTransitionEnd = () => {
    if (!showControls) {
      isAnimatingRef.current = false;
      return;
    }

    if (currentIndex >= totalProducts + itemsPerView) {
      setWithTransition(false);
      setCurrentIndex(itemsPerView);
    } else if (currentIndex <= 0) {
      setWithTransition(false);
      setCurrentIndex(totalProducts);
    }
    isAnimatingRef.current = false;
  };

  // Safety unlock in case transitionend does not fire
  useEffect(() => {
    const timer = setTimeout(() => {
      isAnimatingRef.current = false;
    }, 600);
    return () => clearTimeout(timer);
  }, [currentIndex]);

  // Autoplay pause triggers: hover, focus, touch, reduced motion
  const sliderRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouchActive, setIsTouchActive] = useState(false);

  // Robust focusin / focusout detection for keyboard focus pause
  useEffect(() => {
    const container = sliderRef.current;
    if (!container) return;

    const onFocusIn = () => setIsFocused(true);
    const onFocusOut = (e) => {
      if (!container.contains(e.relatedTarget)) {
        setIsFocused(false);
      }
    };

    container.addEventListener('focusin', onFocusIn);
    container.addEventListener('focusout', onFocusOut);
    return () => {
      container.removeEventListener('focusin', onFocusIn);
      container.removeEventListener('focusout', onFocusOut);
    };
  }, [totalProducts]);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);
      const listener = (e) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  const isPaused = isHovered || isFocused || isTouchActive || prefersReducedMotion;

  // 3-second automatic sliding
  useEffect(() => {
    if (isPaused || !showControls) return;

    const interval = setInterval(() => {
      handleNext();
    }, 3000);

    return () => clearInterval(interval);
  }, [isPaused, showControls, handleNext]);

  // Mobile touch swipe handling
  const touchStartX = useRef(0);
  const touchDeltaX = useRef(0);

  const handleTouchStart = (e) => {
    setIsTouchActive(true);
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e) => {
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };

  const handleTouchEnd = () => {
    const threshold = 40;
    if (touchDeltaX.current > threshold) {
      handlePrev();
    } else if (touchDeltaX.current < -threshold) {
      handleNext();
    }
    setIsTouchActive(false);
  };

  // Hide the section completely when no discounted products are available
  if (totalProducts === 0) {
    return null;
  }

  const slideWidthPercent = 100 / itemsPerView;

  return (
    <section className="py-5 bg-white border-top border-bottom special-offers-section" aria-label={t('sections.specialOffersTitle', 'বিশেষ অফার')}>
      <Container>
        <SectionHeading
          title={t('sections.specialOffersTitle', 'বিশেষ অফার')}
          subtitle={t('sections.specialOffersSubtitle', 'সীমিত সময়ের আকর্ষণীয় মূল্যছাড়')}
          align="left"
          action={
            <div className="d-flex align-items-center gap-3">
              <Link to="/offers">
                <Button variant="ghost" size="sm">
                  {t('sections.viewAll', 'সকল অফার দেখুন')} →
                </Button>
              </Link>
            </div>
          }
        />

        <div
          ref={sliderRef}
          className="special-offers-slider-container"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onMouseOver={() => setIsHovered(true)}
          onMouseOut={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsHovered(false);
            }
          }}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={() => setIsFocused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          aria-roledescription="carousel"
          aria-label="বিশেষ অফার পণ্যের তালিকা"
        >
          {showControls && (
            <button
              type="button"
              className="special-offers-side-btn special-offers-side-prev"
              onClick={handlePrev}
              aria-label="পূর্ববর্তী পণ্য"
            >
              <ChevronLeft size={22} />
            </button>
          )}

          <div className="special-offers-track-wrapper">
            <div
              className="special-offers-track"
              style={{
                transform: `translateX(-${currentIndex * slideWidthPercent}%)`,
                transition: withTransition && !prefersReducedMotion
                  ? 'transform 500ms cubic-bezier(0.25, 1, 0.5, 1)'
                  : 'none'
              }}
              onTransitionEnd={handleTransitionEnd}
            >
              {slides.map((product) => (
                <div
                  key={product._slideKey}
                  className="special-offers-slide"
                  style={{
                    flex: `0 0 ${slideWidthPercent}%`,
                    maxWidth: `${slideWidthPercent}%`
                  }}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>

          {showControls && (
            <button
              type="button"
              className="special-offers-side-btn special-offers-side-next"
              onClick={handleNext}
              aria-label="পরবর্তী পণ্য"
            >
              <ChevronRight size={22} />
            </button>
          )}
        </div>
      </Container>
    </section>
  );
}
