import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Truck, Heart, ShoppingBag, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import BrandLogo from '../common/BrandLogo';
import { useCart } from '../../context/CartContext';
import { formatNumber } from '../../utils/formatters';

const navItemsConfig = [
  { key: 'nav.home', defaultLabel: 'প্রচ্ছদ', path: '/' },
  { key: 'nav.shop', defaultLabel: 'সকল পণ্য', path: '/shop' },
  { key: 'nav.newArrivals', defaultLabel: 'নতুন কালেকশন', path: '/new-arrivals' },
  { key: 'nav.categories', defaultLabel: 'ক্যাটাগরি', path: '/category/all' },
  { key: 'nav.specialOffers', defaultLabel: 'বিশেষ অফার', path: '/offers' },
  { key: 'nav.about', defaultLabel: 'আমাদের সম্পর্কে', path: '/about' },
  { key: 'nav.contact', defaultLabel: 'যোগাযোগ', path: '/contact' }
];

export default function Header({ onOpenMobileMenu }) {
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const { cartCount, wishlistCount } = useCart();

  // Sticky navbar scroll detection
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle outside click & Escape to close expandable search
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setSearchExpanded(false);
        setIsInputFocused(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchExpanded(false);
        setIsInputFocused(false);
        searchInputRef.current?.blur();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Submit search
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
      setSearchExpanded(false);
      setIsInputFocused(false);
      setMobileSearchOpen(false);
    }
  };

  const handleSearchTriggerClick = () => {
    if (!searchExpanded) {
      setSearchExpanded(true);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      if (searchQuery.trim()) {
        navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
        setSearchExpanded(false);
      } else {
        searchInputRef.current?.focus();
      }
    }
  };

  return (
    <header className={`bb-header ${isScrolled ? 'scrolled is-scrolled' : ''}`}>
      {/* 1. Desktop & Tablet Large Header */}
      <div className="bb-header-desktop bb-desktop-header">
        <div className="container bb-header-inner navbar-inner">
          {/* Logo Section */}
          <div className="bb-logo-wrapper">
            <BrandLogo size="md" showTagline={false} />
          </div>

          {/* Single Continuous Navigation Links */}
          <nav className="bb-nav bb-header-nav" aria-label={t('nav.toggleMenu', 'প্রধান নেভিগেশন')}>
            <ul className="bb-nav-list">
              {navItemsConfig.map((item) => (
                <li key={item.path} className="bb-nav-item">
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `bb-nav-link ${isActive ? 'active' : ''}`
                    }
                  >
                    {t(item.key, item.defaultLabel)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Action Icons Section */}
          <div className="bb-actions bb-header-actions">
            {/* Expandable Search Component */}
            <div
              ref={searchContainerRef}
              className={`bb-search-expandable ${searchExpanded ? 'expanded is-expanded' : ''}`}
            >
              <button
                type="button"
                className="bb-icon-btn bb-search-trigger-btn"
                onClick={handleSearchTriggerClick}
                onFocus={() => setSearchExpanded(true)}
                aria-label={t('nav.searchAria', 'অনুসন্ধান')}
                aria-expanded={searchExpanded}
              >
                <Search size={20} />
              </button>

              <form
                className="bb-search-expandable-form"
                onSubmit={handleSearchSubmit}
                role="search"
              >
                <input
                  ref={searchInputRef}
                  type="search"
                  className="bb-search-expandable-input"
                  placeholder={t('nav.searchPlaceholder', 'পোশাক বা কালেকশন খুঁজুন...')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    setIsInputFocused(true);
                    setSearchExpanded(true);
                  }}
                  onBlur={() => {
                    setIsInputFocused(false);
                    if (!searchQuery.trim()) {
                      setTimeout(() => {
                        if (!searchContainerRef.current?.matches(':hover')) {
                          setSearchExpanded(false);
                        }
                      }, 150);
                    }
                  }}
                  aria-label={t('nav.searchAria', 'পণ্য খুঁজুন')}
                />
                <button
                  type="submit"
                  className="bb-search-expandable-submit"
                  aria-label={t('nav.searchAria', 'খুঁজুন')}
                >
                  <Search size={16} />
                </button>
              </form>
            </div>

            {/* Order Tracking */}
            <Link to="/track-order" className="bb-icon-btn" aria-label={t('nav.trackOrder', 'অর্ডার ট্র্যাকিং')}>
              <Truck size={20} />
            </Link>

            {/* Wishlist */}
            <Link to="/wishlist" className="bb-icon-btn" aria-label={t('nav.wishlist', 'পছন্দের তালিকা')}>
              <Heart size={20} />
              <span className="bb-badge">{formatNumber(wishlistCount, i18n.language)}</span>
            </Link>

            {/* Shopping Bag */}
            <Link to="/cart" className="bb-icon-btn" aria-label={t('nav.cart', 'শপিং ব্যাগ')}>
              <ShoppingBag size={20} />
              <span className="bb-badge">{formatNumber(cartCount, i18n.language)}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Tablet and Mobile Header */}
      <div className="bb-mobile-header container">
        <button
          type="button"
          className="bb-icon-btn"
          onClick={onOpenMobileMenu}
          aria-label={t('nav.toggleMenu', 'মেনু খুলুন')}
        >
          <Menu size={24} />
        </button>

        <div className="flex-grow-1 text-center">
          <BrandLogo size="sm" showTagline={false} />
        </div>

        <div className="d-flex align-items-center gap-1">
          <button
            type="button"
            className="bb-icon-btn"
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            aria-label={t('nav.searchAria', 'অনুসন্ধান টগল করুন')}
          >
            {mobileSearchOpen ? <X size={20} /> : <Search size={20} />}
          </button>
          <Link to="/cart" className="bb-icon-btn" aria-label={t('nav.cart', 'শপিং ব্যাগ')}>
            <ShoppingBag size={20} />
            <span className="bb-badge">{formatNumber(cartCount, i18n.language)}</span>
          </Link>
        </div>
      </div>

      {/* Mobile Search Dropdown Drawer */}
      {mobileSearchOpen && (
        <div className="bb-mobile-search-drawer px-3 pb-3 d-md-none">
          <form className="bb-search-form w-100 mt-2" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              className="bb-search-input"
              placeholder={t('nav.searchPlaceholder', 'পোশাক বা কালেকশন খুঁজুন...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              aria-label={t('nav.searchAria', 'পণ্য খুঁজুন')}
            />
            <button type="submit" className="bb-search-button" aria-label={t('nav.searchAria', 'খুঁজুন')}>
              <Search size={18} />
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
