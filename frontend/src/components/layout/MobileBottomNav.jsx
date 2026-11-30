import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, Heart, ShoppingBag, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCart } from '../../context/CartContext';
import { formatNumber } from '../../utils/formatters';

export default function MobileBottomNav() {
  const { t, i18n } = useTranslation();
  const { cartCount, wishlistCount } = useCart();

  const bottomNavItems = [
    { label: t('nav.home', 'প্রচ্ছদ'), path: '/', icon: Home, end: true },
    { label: t('nav.shop', 'পণ্য'), path: '/shop', icon: LayoutGrid, end: false },
    { label: t('nav.wishlist', 'পছন্দ'), path: '/wishlist', icon: Heart, end: false, badge: wishlistCount },
    { label: t('nav.cart', 'ব্যাগ'), path: '/cart', icon: ShoppingBag, end: false, badge: cartCount },
    { label: t('nav.trackOrder', 'ট্র্যাকিং'), path: '/track-order', icon: Truck, end: false }
  ];

  return (
    <nav className="bb-mobile-bottom-nav" aria-label={t('nav.toggleMenu', 'মোবাইল বটম নেভিগেশন')}>
      {bottomNavItems.map((item) => {
        const IconComponent = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            className={({ isActive }) =>
              `bb-bottom-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <div className="position-relative d-inline-flex">
              <IconComponent size={20} strokeWidth={2} />
              {item.badge > 0 && (
                <span
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                  style={{ fontSize: '0.65rem', padding: '0.2em 0.4em' }}
                >
                  {formatNumber(item.badge, i18n.language)}
                </span>
              )}
            </div>
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
