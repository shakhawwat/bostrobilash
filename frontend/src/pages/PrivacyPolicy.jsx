import React from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';

export default function PrivacyPolicy() {
  const { i18n } = useTranslation();
  return (
    <div className="pt-2 pb-4">
      <Container>
        <div className="p-4 rounded-4 bg-white" style={{ border: '1px solid var(--color-border)' }}>
          <p className="mb-0 text-muted">
            {i18n.language === 'en'
              ? 'Privacy and customer data protection policy will be updated here shortly.'
              : 'গ্রাহকের তথ্যের গোপনীয়তা ও সুরক্ষা সংক্রান্ত নীতিমালা শীঘ্রই সংযুক্ত করা হবে।'}
          </p>
        </div>
      </Container>
    </div>
  );
}
