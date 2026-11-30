import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AnnouncementBar from '../components/layout/AnnouncementBar';
import Header from '../components/layout/Header';
import Navigation from '../components/layout/Navigation';
import Footer from '../components/layout/Footer';
import MobileMenu from '../components/layout/MobileMenu';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import ChatWidget from '../components/chat/ChatWidget';
import { initMetaTracking, trackPageView } from '../services/trackingService';

export default function StorefrontLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerWrapRef = useRef(null);
  const location = useLocation();

  // Initialize Meta Pixel tracking on storefront mount
  useEffect(() => {
    initMetaTracking();
  }, []);

  // Track PageView on React Router navigation
  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  // Dynamically compute and publish the total header height (including AnnouncementBar)
  useEffect(() => {
    const updateHeaderHeight = () => {
      const el = headerWrapRef.current;
      if (el) {
        const height = el.getBoundingClientRect().height;
        if (height > 0) {
          document.documentElement.style.setProperty('--header-height', `${height}px`);
        }
      }
    };

    updateHeaderHeight();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && headerWrapRef.current) {
      ro = new ResizeObserver(() => {
        updateHeaderHeight();
      });
      ro.observe(headerWrapRef.current);
    }

    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateHeaderHeight);
    };
  }, []);

  return (
    <div className="bb-storefront-wrapper d-flex flex-column min-vh-100">
      <div ref={headerWrapRef} className="bb-storefront-header-wrap">
        <AnnouncementBar />
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      </div>
      <Navigation />

      <main className="flex-grow-1 bb-storefront-main">
        <Outlet />
      </main>

      <Footer />
      <MobileBottomNav />
      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
      <ChatWidget />
    </div>
  );
}
