import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Shop from './Shop';
import { trackSearch } from '../services/trackingService';

export default function Search() {
  const [searchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const query = searchParams.get('q') || '';

  useEffect(() => {
    if (query && query.trim()) {
      trackSearch(query.trim());
    }
  }, [query]);

  const title = query
    ? (i18n.language === 'en' ? `Search results for "${query}"` : `"${query}" এর অনুসন্ধান ফলাফল`)
    : t('nav.search', 'পণ্য অনুসন্ধান');

  return (
    <Shop
      pageTitle={title}
    />
  );
}
