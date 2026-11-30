import React from 'react';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  icon = null,
  onClick,
  className = '',
  ...props
}) {
  const variantClass = `bb-btn-${variant}`;
  const sizeClass = size !== 'md' ? `bb-btn-${size}` : '';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`bb-btn ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
      ) : icon ? (
        <span className="d-inline-flex">{icon}</span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}
