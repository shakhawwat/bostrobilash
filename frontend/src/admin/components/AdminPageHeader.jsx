import React from 'react';

export default function AdminPageHeader({
  title,
  subtitle,
  children
}) {
  return (
    <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4">
      <div>
        <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
          {title}
        </h1>
        {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
      </div>
      {children && <div className="d-flex align-items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}
