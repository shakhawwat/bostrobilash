import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  ExternalLink,
  KeyRound,
  LogOut,
  User,
  Clock,
  ChevronDown,
  Type
} from 'lucide-react';
import adminAuthService from '../../services/adminAuthService';

export default function AdminHeader({
  admin,
  onOpenMobileMenu,
  onToggleSidebar,
  textSize = 'standard',
  onChangeTextSize
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [textSizeOpen, setTextSizeOpen] = useState(false);
  const [dhakaTime, setDhakaTime] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef(null);
  const textSizeRef = useRef(null);
  const navigate = useNavigate();

  // Live Asia/Dhaka date & time formatter
  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Dhaka',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }).format(now);
        setDhakaTime(formatted);
      } catch (e) {
        setDhakaTime(new Date().toLocaleDateString());
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (textSizeRef.current && !textSizeRef.current.contains(e.target)) {
        setTextSizeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      const csrf = await adminAuthService.getCsrfToken();
      await adminAuthService.logout(csrf.csrfToken);
      navigate('/admin/login', { replace: true });
    } catch (err) {
      navigate('/admin/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="bb-admin-header">
      {/* Left: Mobile hamburger & Desktop toggle */}
      <div className="d-flex align-items-center gap-2">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-lg-none p-1"
          onClick={onOpenMobileMenu}
          aria-label="Open Navigation Menu"
        >
          <Menu size={20} />
        </button>

        <div className="d-none d-md-flex align-items-center gap-2 text-secondary small">
          <Clock size={16} />
          <span>{dhakaTime} (Dhaka)</span>
        </div>
      </div>

      {/* Right: Actions, Text Size, Storefront link & Profile */}
      <div className="d-flex align-items-center gap-2">
        {/* Text Size Accessibility Control */}
        <div className="position-relative" ref={textSizeRef}>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            onClick={() => setTextSizeOpen(!textSizeOpen)}
            title="Adjust text size for easier reading"
            style={{ height: '36px' }}
          >
            <Type size={15} />
            <span className="d-none d-sm-inline">Text Size</span>
          </button>

          {textSizeOpen && (
            <div
              className="position-absolute end-0 mt-1 shadow-sm bg-white border rounded py-1"
              style={{ zIndex: 1060, width: '160px', borderColor: 'var(--admin-border)' }}
            >
              <button
                type="button"
                className={`dropdown-item px-3 py-2 small d-flex justify-content-between ${textSize === 'standard' ? 'fw-bold text-primary' : ''}`}
                onClick={() => { onChangeTextSize?.('standard'); setTextSizeOpen(false); }}
              >
                <span>Standard (16px)</span>
                {textSize === 'standard' && '✓'}
              </button>
              <button
                type="button"
                className={`dropdown-item px-3 py-2 small d-flex justify-content-between ${textSize === 'large' ? 'fw-bold text-primary' : ''}`}
                onClick={() => { onChangeTextSize?.('large'); setTextSizeOpen(false); }}
              >
                <span>Large (18px)</span>
                {textSize === 'large' && '✓'}
              </button>
              <button
                type="button"
                className={`dropdown-item px-3 py-2 small d-flex justify-content-between ${textSize === 'xl' ? 'fw-bold text-primary' : ''}`}
                onClick={() => { onChangeTextSize?.('xl'); setTextSizeOpen(false); }}
              >
                <span>Extra Large (20px)</span>
                {textSize === 'xl' && '✓'}
              </button>
            </div>
          )}
        </div>

        {/* View Storefront Link */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
          title="Open customer storefront in new tab"
          style={{ height: '36px' }}
        >
          <ExternalLink size={15} />
          <span className="d-none d-sm-inline">View Store</span>
        </a>

        {/* Profile Dropdown */}
        <div className="position-relative" ref={dropdownRef}>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            aria-expanded={dropdownOpen}
            aria-label="User Account Menu"
            style={{ height: '36px' }}
          >
            <div
              className="rounded-circle d-flex align-items-center justify-content-center text-white"
              style={{ width: '24px', height: '24px', backgroundColor: '#650D23', fontSize: '12px', fontWeight: 'bold' }}
            >
              {(admin?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <span className="d-none d-md-inline font-weight-medium">
              {admin?.name || 'Administrator'}
            </span>
            <ChevronDown size={14} />
          </button>

          {dropdownOpen && (
            <div
              className="position-absolute end-0 mt-1 shadow bg-white border rounded py-1"
              style={{ zIndex: 1060, width: '220px', borderColor: 'var(--admin-border)' }}
            >
              <div className="px-3 py-2 border-bottom">
                <div className="fw-semibold text-truncate">{admin?.name || 'Store Administrator'}</div>
                <div className="text-muted small text-truncate mb-1">{admin?.email || 'admin@bostrobilash.com'}</div>
                <span className="badge bb-badge-burgundy" style={{ fontSize: '11px', fontWeight: '600' }}>
                  {admin?.roleDetails?.name || admin?.role?.replace('_', ' ').toUpperCase() || 'ADMIN'}
                </span>
              </div>

              <Link
                to="/admin/settings"
                className="dropdown-item px-3 py-2 small d-flex align-items-center gap-2"
                onClick={() => setDropdownOpen(false)}
              >
                <User size={15} className="text-secondary" />
                <span>General Settings</span>
              </Link>

              <Link
                to="/admin/change-password"
                className="dropdown-item px-3 py-2 small d-flex align-items-center gap-2"
                onClick={() => setDropdownOpen(false)}
              >
                <KeyRound size={15} className="text-secondary" />
                <span>Change Password</span>
              </Link>

              <div className="dropdown-divider my-1"></div>

              <button
                type="button"
                className="dropdown-item px-3 py-2 small text-danger d-flex align-items-center gap-2"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut size={15} />
                <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
