import React from 'react';
import { PackageOpen } from 'lucide-react';
import Button from './Button';

export default function EmptyState({
  title = 'কিছু পাওয়া যায়নি',
  description = 'এই মুহূর্তে কোনো তথ্য প্রদর্শনের জন্য নেই।',
  icon = null,
  actionText = null,
  onAction = null
}) {
  return (
    <div className="bb-state-box">
      <div className="bb-state-icon">
        {icon || <PackageOpen size={48} strokeWidth={1.5} />}
      </div>
      <h3 className="bb-state-title">{title}</h3>
      <p className="bb-state-desc">{description}</p>
      {actionText && onAction && (
        <Button variant="primary" onClick={onAction}>
          {actionText}
        </Button>
      )}
    </div>
  );
}
