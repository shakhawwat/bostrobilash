import React from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';

export default function ReturnPolicy() {
  const { i18n } = useTranslation();
  return (
    <div className="pt-2 pb-4">
      <Container>
        <div className="p-4 rounded-4 bg-white" style={{ border: '1px solid var(--color-border)' }}>
          <p className="mb-0 text-muted">
            {i18n.language === 'en'
              ? 'Return and exchange policy guidelines will be updated here shortly.'
              : 'পণ্য ফেরত ও পরিবর্তনের বিস্তারিত নিয়মাবলি শীঘ্রই সংযুক্ত করা হবে।'}
          </p>
        </div>
      </Container>
    </div>
  );
}
