import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import ProductGrid from '../products/ProductGrid';
import Button from '../common/Button';

export default function FeaturedProducts({ products = [] }) {
  const { t } = useTranslation();

  return (
    <section className="py-5" aria-label={t('sections.featuredTitle', 'জনপ্রিয় কালেকশন')}>
      <Container>
        <SectionHeading
          title={t('sections.featuredTitle', 'জনপ্রিয় কালেকশন')}
          subtitle={t('sections.featuredSubtitle', 'গ্রাহকদের পছন্দের শীর্ষে থাকা পোশাকসমূহ')}
          align="left"
          action={
            <Link to="/shop">
              <Button variant="ghost" size="sm">
                {t('sections.viewAll', 'সকল পণ্য দেখুন')} →
              </Button>
            </Link>
          }
        />

        <ProductGrid
          products={products}
          emptyTitle={t('shop.noProductsFound', 'কোনো ফিচার্ড পণ্য নেই')}
          emptyDescription={t('shop.noProductsDesc', 'শীঘ্রই আমাদের নির্বাচিত পোশাক এখানে প্রদর্শিত হবে।')}
        />
      </Container>
    </section>
  );
}
