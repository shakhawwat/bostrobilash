import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from './components/AdminSidebar';
import AdminHeader from './components/AdminHeader';
import '../styles/admin.css';

export default function AdminLayout({ admin }) {
  // Collapsed sidebar preference persisted in localStorage
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('bb_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [mobileOpen, setMobileOpen] = useState(false);

  // Text size preference: 'standard', 'large', 'xl'
  const [textSize, setTextSize] = useState(() => {
    try {
      return localStorage.getItem('bb_admin_text_size') || 'standard';
    } catch {
      return 'standard';
    }
  });

  const handleTextSizeChange = (newSize) => {
    setTextSize(newSize);
    try {
      localStorage.setItem('bb_admin_text_size', newSize);
    } catch {}
  };

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('bb_admin_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const textSizeClass = textSize === 'large' ? 'text-size-large' : textSize === 'xl' ? 'text-size-xl' : '';

  return (
    <div className={`bb-admin-layout ${textSizeClass}`}>
      {/* Sidebar */}
      <AdminSidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="bb-admin-main">
        <AdminHeader
          admin={admin}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onToggleSidebar={toggleCollapse}
          textSize={textSize}
          onChangeTextSize={handleTextSizeChange}
        />

        <main className="bb-admin-content">
          <Outlet context={{ admin, textSize, onChangeTextSize: handleTextSizeChange }} />
        </main>
      </div>
    </div>
  );
}
