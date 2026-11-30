import React from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';

export default function Terms() {
  const { i18n } = useTranslation();
  return (
    <div className="pt-2 pb-4">
      <Container>
        <div className="p-4 rounded-4 bg-white" style={{ border: '1px solid var(--color-border)' }}>
          <p className="mb-0 text-muted">
            {i18n.language === 'en'
              ? 'Website terms and conditions of use will be updated here shortly.'
              : 'ওয়েবসাইট ব্যবহারের নিয়ম ও শর্তাবলি শীঘ্রই সংযুক্ত করা হবে।'}
          </p>
        </div>
      </Container>
    </div>
  );
}
