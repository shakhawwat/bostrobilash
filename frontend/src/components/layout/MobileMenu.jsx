import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import BrandLogo from '../common/BrandLogo';

const menuLinksConfig = [
  { key: 'nav.home', defaultLabel: 'প্রচ্ছদ', path: '/' },
  { key: 'nav.shop', defaultLabel: 'সকল পণ্য', path: '/shop' },
  { key: 'nav.newArrivals', defaultLabel: 'নতুন কালেকশন', path: '/new-arrivals' },
  { key: 'nav.categories', defaultLabel: 'ক্যাটাগরি', path: '/category/all' },
  { key: 'nav.specialOffers', defaultLabel: 'বিশেষ অফার', path: '/offers' },
  { key: 'nav.about', defaultLabel: 'আমাদের সম্পর্কে', path: '/about' },
  { key: 'nav.contact', defaultLabel: 'যোগাযোগ', path: '/contact' },
  { key: 'nav.trackOrder', defaultLabel: 'অর্ডার ট্র্যাকিং', path: '/track-order' }
];

export default function MobileMenu({ isOpen, onClose }) {
  const { t } = useTranslation();
  const drawerRef = useRef(null);

  // Close on Escape & Lock body scroll when drawer is open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <>
      <div
        className={`bb-drawer-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={drawerRef}
        className={`bb-drawer ${isOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.toggleMenu', 'মোবাইল মেনু')}
      >
        <div className="bb-drawer-header">
          <BrandLogo size="sm" showTagline={false} />
          <button
            type="button"
            className="bb-icon-btn"
            onClick={onClose}
            aria-label={t('common.close', 'মেনু বন্ধ করুন')}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="bb-drawer-nav">
          <ul className="bb-drawer-list">
            {menuLinksConfig.map((link) => (
              <li key={link.path} className="bb-drawer-item">
                <NavLink
                  to={link.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `bb-drawer-link ${isActive ? 'active' : ''}`
                  }
                >
                  {t(link.key, link.defaultLabel)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
