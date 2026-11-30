import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../common/Container';
import Button from '../common/Button';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { getImageUrl } from '../../utils/imageUtils';

export default function HeroBanner({ banners = [] }) {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === 'en';

  // Fallback high-quality curated slides using authentic local product photographs
  const defaultSlides = useMemo(() => [
    {
      id: 'slide-1',
      badge: t('hero.slide1Badge', 'বস্ত্রবিলাসের প্রিমিয়াম কালেকশন'),
      title: t('hero.slide1Title', 'ঐতিহ্যের ছোঁয়ায় আপনার সৌন্দর্য'),
      description: t('hero.slide1Desc', 'প্রতিটি পোশাকে থাকুক আপনার নিজস্ব গল্প ও আভিজাত্যের নিখুঁত ছোঁয়া। ঐতিহ্যবাহী বুনন শৈলীর আধুনিক সমাহার।'),
      image: '/banner1.png',
      primaryCtaText: t('hero.slide1Cta1', 'কালেকশন দেখুন'),
      primaryCtaLink: '/shop',
      secondaryCtaText: t('hero.slide1Cta2', 'সকল পণ্য'),
      secondaryCtaLink: '/category/saree'
    },
    {
      id: 'slide-2',
      badge: t('hero.slide2Badge', 'আভিজাত্যের প্রতিটি বুনন'),
      title: t('hero.slide2Title', 'আধুনিক রুচিতে নান্দনিক থ্রি-পিস'),
      description: t('hero.slide2Desc', 'দৈনন্দিন স্বাচ্ছন্দ্য ও উৎসবের আবহে প্রিমিয়াম ফেব্রিক ও এক্সক্লুসিভ ডিজাইনের অপূর্ব মেলবন্ধন।'),
      image: '/product/3pcs.png',
      primaryCtaText: t('hero.slide2Cta1', 'থ্রি-পিস কালেকশন'),
      primaryCtaLink: '/category/three-piece',
      secondaryCtaText: t('hero.slide2Cta2', 'সকল পণ্য'),
      secondaryCtaLink: '/shop'
    },
    {
      id: 'slide-3',
      badge: t('hero.slide3Badge', 'পরিমার্জিত শালীনতা'),
      title: t('hero.slide3Title', 'প্রিমিয়াম আবায়া ও বোরকা সমাহার'),
      description: t('hero.slide3Desc', 'মার্জিত কাট ও নিখুঁত ফিনিশিংয়ে আধুনিক রুচিশীল নারীদের জন্য সেরা শালীন পোশাকের আয়োজন।'),
      image: '/product/borka.png',
      primaryCtaText: t('hero.slide3Cta1', 'আবায়া দেখুন'),
      primaryCtaLink: '/category/abaya',
      secondaryCtaText: t('hero.slide3Cta2', 'সকল পণ্য'),
      secondaryCtaLink: '/shop'
    },
    {
      id: 'slide-4',
      badge: t('hero.slide4Badge', 'ট্রেন্ডি ও ক্যাজুয়াল'),
      title: t('hero.slide4Title', 'আরামদায়ক ডিজাইনার টু-পিস'),
      description: t('hero.slide4Desc', 'দৈনন্দিন ব্যবহার ও কাজের পরিবেশের উপযোগী সেরা সুতি ও লিনেন কাপড়ের নিখুঁত টু-পিস।'),
      image: '/product/2pcs.png',
      primaryCtaText: t('hero.slide4Cta1', 'টু-পিস দেখুন'),
      primaryCtaLink: '/category/two-piece',
      secondaryCtaText: t('hero.slide4Cta2', 'সকল পণ্য'),
      secondaryCtaLink: '/shop'
    }
  ], [t]);

  // Prepare slides from props or fallbacks, supporting bilingual and custom admin banners
  const slides = useMemo(() => {
    if (banners && banners.length >= 3) {
      return banners.map((b, i) => {
        const fallback = defaultSlides[i % defaultSlides.length];
        const title = isEn ? (b.titleEn || b.title || fallback.title) : (b.title || fallback.title);
        const badge = isEn ? (b.subtitleEn || b.subtitle || fallback.badge) : (b.subtitle || fallback.badge);
        const description = isEn ? (b.descriptionEn || fallback.description) : fallback.description;
        const bannerImg = isEn && b.imageEn ? b.imageEn : (b.image || fallback.image);
        const ctaText = isEn ? (b.buttonTextEn || b.buttonText || fallback.primaryCtaText) : (b.buttonText || fallback.primaryCtaText);

        return {
          id: b._id || `banner-${i}`,
          badge,
          title,
          description,
          image: bannerImg,
          primaryCtaText: ctaText,
          primaryCtaLink: b.targetUrl || fallback.primaryCtaLink,
          secondaryCtaText: fallback.secondaryCtaText,
          secondaryCtaLink: fallback.secondaryCtaLink
        };
      });
    }

    if (banners && banners.length > 0) {
      const b0 = banners[0];
      const title = isEn ? (b0.titleEn || b0.title || defaultSlides[0].title) : (b0.title || defaultSlides[0].title);
      const badge = isEn ? (b0.subtitleEn || b0.subtitle || defaultSlides[0].badge) : (b0.subtitle || defaultSlides[0].badge);
      const description = isEn ? (b0.descriptionEn || defaultSlides[0].description) : defaultSlides[0].description;
      const bannerImg = isEn && b0.imageEn ? b0.imageEn : (b0.image || defaultSlides[0].image);
      const ctaText = isEn ? (b0.buttonTextEn || b0.buttonText || defaultSlides[0].primaryCtaText) : (b0.buttonText || defaultSlides[0].primaryCtaText);

      const activeFirst = {
        id: b0._id || 'banner-0',
        badge,
        title,
        description,
        image: bannerImg,
        primaryCtaText: ctaText,
        primaryCtaLink: b0.targetUrl || defaultSlides[0].primaryCtaLink,
        secondaryCtaText: defaultSlides[0].secondaryCtaText,
        secondaryCtaLink: defaultSlides[0].secondaryCtaLink
      };
      return [activeFirst, ...defaultSlides.slice(1)];
    }

    return defaultSlides;
  }, [banners, defaultSlides, isEn]);

  const totalSlides = slides.length;

  // Extended slides with clones for seamless infinite looping
  const extendedSlides = useMemo(() => {
    if (totalSlides <= 1) return slides;
    const firstClone = { ...slides[0], id: `${slides[0].id || 's0'}-clone-first` };
    const lastClone = { ...slides[totalSlides - 1], id: `${slides[totalSlides - 1].id || 'sn'}-clone-last` };
    return [lastClone, ...slides, firstClone];
  }, [slides, totalSlides]);

  // displayIndex: 1 corresponds to slides[0]
  const [displayIndex, setDisplayIndex] = useState(totalSlides > 1 ? 1 : 0);
  const [hasTransition, setHasTransition] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const trackRef = useRef(null);
  const timerRef = useRef(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchEndX = useRef(0);
  const touchEndY = useRef(0);

  // Check prefers-reduced-motion
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ).current;

  // Active dot index (0 to totalSlides - 1)
  const activeDotIndex = totalSlides > 1
    ? (displayIndex - 1 + totalSlides) % totalSlides
    : 0;

  const handleNext = useCallback(() => {
    if (isTransitioning || totalSlides <= 1) return;
    setIsTransitioning(true);
    setHasTransition(true);
    setDisplayIndex((prev) => prev + 1);
  }, [isTransitioning, totalSlides]);

  const handlePrev = useCallback(() => {
    if (isTransitioning || totalSlides <= 1) return;
    setIsTransitioning(true);
    setHasTransition(true);
    setDisplayIndex((prev) => prev - 1);
  }, [isTransitioning, totalSlides]);

  const goToSlide = useCallback((targetIndex) => {
    if (isTransitioning || totalSlides <= 1) return;
    if (targetIndex === activeDotIndex) return;
    setIsTransitioning(true);
    setHasTransition(true);
    setDisplayIndex(targetIndex + 1);
  }, [isTransitioning, totalSlides, activeDotIndex]);

  // Handle transition end for clone jumping
  const handleTransitionEnd = (e) => {
    if (e && e.target !== trackRef.current) return;
    if (e && e.propertyName !== 'transform') return;

    if (displayIndex === totalSlides + 1) {
      setHasTransition(false);
      setDisplayIndex(1);
    } else if (displayIndex === 0) {
      setHasTransition(false);
      setDisplayIndex(totalSlides);
    }
    setIsTransitioning(false);
  };

  // Restore transition after instantaneous reset
  useEffect(() => {
    if (!hasTransition) {
      if (trackRef.current) {
        void trackRef.current.offsetHeight; // Force reflow
      }
      const raf = requestAnimationFrame(() => {
        setHasTransition(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [hasTransition]);

  // Safety timer to prevent isTransitioning from being stuck if transitionend drops
  useEffect(() => {
    if (!isTransitioning) return;
    const safety = setTimeout(() => {
      if (displayIndex === totalSlides + 1) {
        setHasTransition(false);
        setDisplayIndex(1);
      } else if (displayIndex === 0) {
        setHasTransition(false);
        setDisplayIndex(totalSlides);
      }
      setIsTransitioning(false);
    }, 750);
    return () => clearTimeout(safety);
  }, [isTransitioning, displayIndex, totalSlides]);

  // Autoplay: 5 seconds, pauses on hover and keyboard focus
  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (prefersReducedMotion || !isPlaying || isHovered || isFocused || totalSlides <= 1) {
      return;
    }

    timerRef.current = setInterval(() => {
      handleNext();
    }, 5000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, isHovered, isFocused, totalSlides, handleNext, prefersReducedMotion]);

  // Touch Swipe Handlers
  const handleTouchStart = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    touchEndX.current = e.touches[0].clientX;
    touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    const deltaX = touchStartX.current - touchEndX.current;
    const deltaY = Math.abs(touchStartY.current - touchEndY.current);
    const minSwipeDistance = 45;

    if (Math.abs(deltaX) > minSwipeDistance && Math.abs(deltaX) > deltaY) {
      if (deltaX > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  const trackTransform = totalSlides > 1
    ? `translateX(-${displayIndex * 100}%)`
    : 'translateX(0%)';

  return (
    <section
      className="bb-hero-section position-relative"
      aria-label={t('nav.home', 'বস্ত্রবিলাস হিরো ব্যানার')}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={() => setIsFocused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-width Slides Track Container */}
      <div className="bb-hero-slides-wrapper w-100 h-100 position-relative">
        <div
          ref={trackRef}
          className={`bb-hero-slides-track ${hasTransition && !prefersReducedMotion ? 'has-transition' : 'no-transition'}`}
          style={{ transform: trackTransform }}
          onTransitionEnd={handleTransitionEnd}
        >
          {extendedSlides.map((slide, idx) => {
            const bgUrl = getImageUrl(slide.image);
            const hasEmbeddedText = Boolean(slide.image && slide.image.includes('banner1'));

            return (
              <div
                key={slide.id || idx}
                className={`hero-slide ${hasEmbeddedText ? 'has-embedded-text' : ''}`}
                aria-hidden={totalSlides > 1 ? (idx !== displayIndex) : false}
              >
                <img
                  src={bgUrl}
                  alt={slide.title || 'বস্ত্রবিলাস ব্যানার'}
                  className="hero-slide-img"
                  loading={idx === 1 ? 'eager' : 'lazy'}
                  fetchpriority={idx === 1 ? 'high' : 'auto'}
                />
                <Container
                  className={`h-100 position-relative d-flex ${
                    hasEmbeddedText ? 'align-items-end pb-2 pb-md-3' : 'align-items-center'
                  }`}
                  style={{ zIndex: 2 }}
                >
                  {hasEmbeddedText ? (
                    <div className="w-100">
                      <div className="visually-hidden">
                        {slide.badge && <span>{slide.badge}</span>}
                        <h1>{slide.title}</h1>
                        <p>{slide.description}</p>
                      </div>
                      <div className="bb-hero-cta-embedded d-flex align-items-center gap-2 flex-nowrap">
                        <Link to={slide.primaryCtaLink || '/shop'}>
                          <Button variant="primary" size="md">
                            {slide.primaryCtaText || t('hero.slide1Cta1', 'কালেকশন দেখুন')}
                          </Button>
                        </Link>
                        <Link to={slide.secondaryCtaLink || '/shop'}>
                          <Button variant="outline" size="md">
                            {slide.secondaryCtaText || t('hero.slide1Cta2', 'সকল পণ্য')}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="row w-100 g-0">
                      <div className="col-12 col-md-9 col-lg-7 col-xl-6">
                        <div className="bb-hero-content">
                          {slide.badge && (
                            <div>
                              <span className="bb-hero-badge">{slide.badge}</span>
                            </div>
                          )}
                          <h1 className="bb-hero-title">{slide.title}</h1>
                          <p className="bb-hero-desc">{slide.description}</p>
                          <div className="d-flex align-items-center gap-3 flex-wrap">
                            <Link to={slide.primaryCtaLink || '/shop'}>
                              <Button variant="primary" size="lg">
                                {slide.primaryCtaText || t('hero.slide1Cta1', 'কালেকশন দেখুন')}
                              </Button>
                            </Link>
                            <Link to={slide.secondaryCtaLink || '/shop'}>
                              <Button variant="outline" size="lg">
                                {slide.secondaryCtaText || t('hero.slide1Cta2', 'সকল পণ্য')}
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </Container>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Slider Controls: Arrows, Dots & Accessible Pause/Play Button */}
      {totalSlides > 1 && (
        <div className="bb-slider-controls" aria-label={t('hero.slideIndicator', 'ব্যানার স্লাইডার নিয়ন্ত্রণ')}>
          {/* Previous Button */}
          <button
            type="button"
            className="bb-icon-btn"
            onClick={handlePrev}
            aria-label={t('hero.prevSlide', 'পূর্ববর্তী স্লাইড')}
            title={t('hero.prevSlide', 'পূর্ববর্তী')}
          >
            <ChevronLeft size={20} />
          </button>

          {/* Slide Indicator Dots */}
          <div className="d-flex align-items-center gap-1" role="tablist" aria-label={t('hero.slideIndicator', 'স্লাইড নির্দেশক')}>
            {slides.map((slide, idx) => (
              <button
                key={slide.id || idx}
                type="button"
                role="tab"
                className={`bb-slider-dot ${idx === activeDotIndex ? 'active' : 'inactive'}`}
                aria-selected={idx === activeDotIndex}
                aria-label={`${t('hero.slideIndicator', 'স্লাইড')} ${idx + 1}`}
                title={`${t('hero.slideIndicator', 'স্লাইড')} ${idx + 1}`}
                onClick={() => goToSlide(idx)}
              />
            ))}
          </div>

          {/* Next Button */}
          <button
            type="button"
            className="bb-icon-btn"
            onClick={handleNext}
            aria-label={t('hero.nextSlide', 'পরবর্তী স্লাইড')}
            title={t('hero.nextSlide', 'পরবর্তী')}
          >
            <ChevronRight size={20} />
          </button>

          {/* Accessible Pause/Play Toggle Button */}
          <button
            type="button"
            className="bb-slider-play-btn ms-2"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? t('hero.pauseAuto', 'স্লাইডার অটো-প্লে থামান') : t('hero.playAuto', 'স্লাইডার অটো-প্লে চালু করুন')}
            title={isPlaying ? t('hero.pauseAuto', 'থামান') : t('hero.playAuto', 'চালু করুন')}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
        </div>
      )}
    </section>
  );
}
