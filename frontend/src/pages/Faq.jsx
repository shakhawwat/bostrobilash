import React from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';

export default function Faq() {
  const { i18n } = useTranslation();
  return (
    <div className="pt-2 pb-4">
      <Container>
        <div className="p-4 rounded-4 bg-white" style={{ border: '1px solid var(--color-border)' }}>
          <p className="mb-0 text-muted">
            {i18n.language === 'en'
              ? 'Frequently Asked Questions will be updated here shortly.'
              : 'সচরাচর জিজ্ঞাসিত প্রশ্নাবলি শীঘ্রই এখানে হালনাগাদ করা হবে।'}
          </p>
        </div>
      </Container>
    </div>
  );
}
