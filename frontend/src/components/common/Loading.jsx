import React from 'react';

export default function Loading({ text = 'লোড হচ্ছে...' }) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center p-5 text-center"
      style={{ minHeight: '200px' }}
      role="status"
      aria-live="polite"
    >
      <div
        className="spinner-border mb-3"
        style={{ color: 'var(--color-primary)', width: '2.5rem', height: '2.5rem' }}
      />
      <span style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-bangla)' }}>
        {text}
      </span>
    </div>
  );
}
