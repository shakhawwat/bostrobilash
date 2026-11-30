import React from 'react';

export default function SectionHeading({
  title,
  subtitle,
  align = 'center',
  action = null,
  className = ''
}) {
  const isCentered = align === 'center';

  return (
    <div
      className={`bb-section-heading ${isCentered ? 'text-center' : 'd-flex justify-content-between align-items-end'} ${className}`}
    >
      <div>
        <h2 className="bb-section-title">{title}</h2>
        {subtitle && <p className="bb-section-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="mt-2 mt-md-0">{action}</div>}
    </div>
  );
}
