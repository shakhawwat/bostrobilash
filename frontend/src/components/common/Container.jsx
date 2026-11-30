import React from 'react';

export default function Container({ children, className = '', fluid = false, style = {}, ...props }) {
  return (
    <div
      className={`${fluid ? 'container-fluid' : 'container'} ${className}`}
      style={{ maxWidth: fluid ? '100%' : 'var(--container-max-width, 1240px)', ...style }}
      {...props}
    >
      {children}
    </div>
  );
}
