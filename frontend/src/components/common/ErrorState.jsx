import React from 'react';
import { AlertCircle } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'একটি সমস্যা দেখা দিয়েছে',
  message = 'দয়া করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
  onRetry = null
}) {
  return (
    <div className="bb-state-box" style={{ borderColor: '#FCA5A5' }}>
      <div className="bb-state-icon" style={{ color: '#DC2626' }}>
        <AlertCircle size={48} strokeWidth={1.5} />
      </div>
      <h3 className="bb-state-title">{title}</h3>
      <p className="bb-state-desc">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          আবার চেষ্টা করুন
        </Button>
      )}
    </div>
  );
}
