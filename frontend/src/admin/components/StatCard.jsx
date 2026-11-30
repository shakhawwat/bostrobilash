import React from 'react';

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  variant = 'primary',
  available = true,
  badgeText
}) {
  const variantMap = {
    primary: { bg: 'rgba(101, 13, 35, 0.08)', color: 'var(--admin-primary, #650D23)' },
    success: { bg: 'rgba(21, 128, 61, 0.1)', color: 'var(--admin-success, #15803D)' },
    warning: { bg: 'rgba(146, 64, 14, 0.1)', color: 'var(--admin-warning, #92400E)' },
    danger: { bg: 'rgba(185, 28, 28, 0.1)', color: 'var(--admin-error, #B91C1C)' },
    info: { bg: 'rgba(30, 64, 175, 0.1)', color: 'var(--admin-info, #1E40AF)' },
    muted: { bg: '#F5F6F8', color: 'var(--admin-text-secondary, #606975)' }
  };

  const style = variantMap[variant] || variantMap.primary;

  return (
    <div className="bb-admin-card p-3 p-md-4">
      <div className="d-flex align-items-start justify-content-between mb-2">
        <span className="text-secondary small fw-medium">{title}</span>
        {Icon && (
          <div
            className="rounded-3 d-flex align-items-center justify-content-center"
            style={{ width: '40px', height: '40px', backgroundColor: style.bg, color: style.color }}
          >
            <Icon size={20} />
          </div>
        )}
      </div>

      <div className="d-flex align-items-baseline gap-2">
        <h3 className="fs-3 fw-bold mb-0" style={{ color: available ? 'var(--admin-text-main, #1F2937)' : '#9CA3AF' }}>
          {available ? value : '—'}
        </h3>
        {badgeText && (
          <span className={`badge ${available ? 'bg-light text-dark border' : 'bg-secondary'}`} style={{ fontSize: '0.75rem' }}>
            {badgeText}
          </span>
        )}
      </div>

      {subtext && (
        <p className="text-secondary small mt-2 mb-0" style={{ fontSize: '0.85rem' }}>
          {subtext}
        </p>
      )}
    </div>
  );
}
