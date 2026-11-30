import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Shop from './Shop';
import categoryService from '../services/categoryService';
import Loading from '../components/common/Loading';
import ErrorState from '../components/common/ErrorState';
import Container from '../components/common/Container';
import { getLocalized } from '../utils/localeUtils';

export default function Category() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    if (slug && slug !== 'all') {
      setLoading(true);
      setError(null);
      categoryService.getCategoryBySlug(slug)
        .then((res) => {
          if (mounted) {
            if (res && res.success) {
              setCategory(res.data);
            } else {
              setError(t('shop.categoryNotFound', 'ক্যাটাগরিটি পাওয়া যায়নি'));
            }
          }
        })
        .catch((err) => {
          if (mounted) {
            setError(err.response?.status === 404 ? t('shop.categoryNotFound', 'ক্যাটাগরিটি পাওয়া যায়নি') : t('shop.failedToLoad', 'তথ্য লোড করতে সমস্যা হয়েছে'));
          }
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    } else {
      setCategory({ name: 'সকল ক্যাটাগরি', nameEn: 'All Categories', slug: '' });
      setLoading(false);
    }

    return () => { mounted = false; };
  }, [slug, t]);

  if (loading) {
    return (
      <Container className="py-5">
        <Loading text={t('shop.loadingText', 'ক্যাটাগরি লোড হচ্ছে...')} />
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-5">
        <ErrorState title={t('shop.categoryNotFound', 'ক্যাটাগরি পাওয়া যায়নি')} message={error} />
      </Container>
    );
  }

  const categoryTitle = getLocalized(category, 'name', i18n.language) || category?.name || t('nav.category', 'ক্যাটাগরি');

  return (
    <Shop
      pageTitle={categoryTitle}
      fixedCategorySlug={slug === 'all' ? null : slug}
    />
  );
}
