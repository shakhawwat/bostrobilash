import React from 'react';

/**
 * Global Status Color System Configuration
 * Explicit foreground and background pairs conforming to WCAG AA contrast.
 */
export const STATUS_THEMES = {
  // Order statuses
  pending: { bg: '#FFF3E5', text: '#9A3412', border: '#FED7AA', label: 'Pending' },
  confirmed: { bg: '#EAF1FF', text: '#1D4ED8', border: '#BFDBFE', label: 'Confirmed' },
  processing: { bg: '#F3ECFF', text: '#6D28D9', border: '#DDD6FE', label: 'Processing' },
  packed: { bg: '#F3ECFF', text: '#6D28D9', border: '#DDD6FE', label: 'Packed' },
  shipped: { bg: '#EEF0FF', text: '#3730A3', border: '#C7D2FE', label: 'Shipped' },
  delivered: { bg: '#EAF8EE', text: '#166534', border: '#BBF7D0', label: 'Delivered' },
  completed: { bg: '#EAF8EE', text: '#166534', border: '#BBF7D0', label: 'Completed' },
  cancelled: { bg: '#FDECEC', text: '#B91C1C', border: '#FECDD3', label: 'Cancelled' },
  returned: { bg: '#FFF5D9', text: '#92400E', border: '#FDE68A', label: 'Returned' },

  // Payment statuses
  paid: { bg: '#EAF8EE', text: '#166534', border: '#BBF7D0', label: 'Paid' },
  unpaid: { bg: '#FDECEC', text: '#B91C1C', border: '#FECDD3', label: 'Unpaid' },
  partially_paid: { bg: '#FFF3E5', text: '#9A3412', border: '#FED7AA', label: 'Partially Paid' },
  'partially-paid': { bg: '#FFF3E5', text: '#9A3412', border: '#FED7AA', label: 'Partially Paid' },
  partial: { bg: '#FFF3E5', text: '#9A3412', border: '#FED7AA', label: 'Partially Paid' },
  refunded: { bg: '#F3ECFF', text: '#6D28D9', border: '#DDD6FE', label: 'Refunded' },

  // Product & Inventory statuses
  active: { bg: '#EAF8EE', text: '#166534', border: '#BBF7D0', label: 'Active' },
  inactive: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0', label: 'Inactive' },
  in_stock: { bg: '#EAF8EE', text: '#166534', border: '#BBF7D0', label: 'In Stock' },
  low_stock: { bg: '#FFF3E5', text: '#9A3412', border: '#FED7AA', label: 'Low Stock' },
  out_of_stock: { bg: '#FDECEC', text: '#B91C1C', border: '#FECDD3', label: 'Out of Stock' },
  draft: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0', label: 'Draft' },
  archived: { bg: '#FEE2E2', text: '#991B1B', border: '#FECACA', label: 'Archived' },

  // Support & Live Chat statuses
  waiting: { bg: '#FFF3E5', text: '#9A3412', border: '#FED7AA', label: 'Waiting' },
  resolved: { bg: '#E7F8F5', text: '#115E59', border: '#99F6E4', label: 'Resolved' },
  open: { bg: '#EAF1FF', text: '#1D4ED8', border: '#BFDBFE', label: 'Open' },
  closed: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0', label: 'Closed' }
};

export default function StatusBadge({
  status,
  label,
  type = 'general',
  count,
  className = '',
  style = {}
}) {
  // Handle stock-specific numeric value
  if (type === 'stock') {
    const num = Number(status);
    if (isNaN(num) || num <= 0) {
      return (
        <span
          className={`status-badge status-out-of-stock ${className}`}
          style={{
            backgroundColor: '#FDECEC',
            color: '#B91C1C',
            border: '1px solid #FECDD3',
            fontSize: '14px',
            fontWeight: 600,
            padding: '5px 12px',
            borderRadius: '6px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1.5,
            whiteSpace: 'nowrap',
            ...style
          }}
        >
          {label || 'Out of Stock'}
        </span>
      );
    }
    if (num <= 5) {
      return (
        <span
          className={`status-badge status-low-stock ${className}`}
          style={{
            backgroundColor: '#FFF3E5',
            color: '#9A3412',
            border: '1px solid #FED7AA',
            fontSize: '14px',
            fontWeight: 600,
            padding: '5px 12px',
            borderRadius: '6px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1.5,
            whiteSpace: 'nowrap',
            ...style
          }}
        >
          {label || `Low Stock (${num})`}
        </span>
      );
    }
    return (
      <span
        className={`status-badge status-active ${className}`}
        style={{
          backgroundColor: '#EAF8EE',
          color: '#166534',
          border: '1px solid #BBF7D0',
          fontSize: '14px',
          fontWeight: 600,
          padding: '5px 12px',
          borderRadius: '6px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1.5,
          whiteSpace: 'nowrap',
          ...style
        }}
      >
        {label || `In Stock (${num})`}
      </span>
    );
  }

  // Normalize key
  let key = status;
  if (typeof status === 'boolean') {
    key = status ? 'active' : 'inactive';
  } else if (typeof status === 'string') {
    key = status.toLowerCase().trim();
  }

  const theme = STATUS_THEMES[key] || {
    bg: '#F1F5F9',
    text: '#475569',
    border: '#E2E8F0',
    label: typeof status === 'string' ? status.replace(/_/g, ' ') : String(status || 'Unknown')
  };

  const displayLabel = label || theme.label;
  const capitalizedLabel =
    typeof displayLabel === 'string' && displayLabel.length > 0
      ? displayLabel.charAt(0).toUpperCase() + displayLabel.slice(1)
      : displayLabel;

  return (
    <span
      className={`status-badge status-${key} ${className}`}
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        border: `1px solid ${theme.border}`,
        fontSize: '14px',
        fontWeight: 600,
        padding: '5px 12px',
        borderRadius: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        ...style
      }}
    >
      {capitalizedLabel}
      {count !== undefined && count !== null ? ` (${count})` : ''}
    </span>
  );
}
