import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import ProductGrid from '../products/ProductGrid';
import Button from '../common/Button';

export default function NewArrivals({ products = [] }) {
  const { t } = useTranslation();

  return (
    <section className="py-5 bg-white" aria-label={t('sections.newArrivalsTitle', 'নতুন কালেকশন')}>
      <Container>
        <SectionHeading
          title={t('sections.newArrivalsTitle', 'নতুন কালেকশন')}
          subtitle={t('sections.newArrivalsSubtitle', 'সদ্য যুক্ত হওয়া ট্রেন্ডি ও এক্সক্লুসিভ পোশাক')}
          align="left"
          action={
            <Link to="/new-arrivals">
              <Button variant="ghost" size="sm">
                {t('sections.viewAll', 'সকল নতুন পণ্য দেখুন')} →
              </Button>
            </Link>
          }
        />

        <ProductGrid
          products={products}
          emptyTitle={t('shop.noProductsFound', 'কোনো নতুন পণ্য নেই')}
          emptyDescription={t('shop.noProductsDesc', 'শীঘ্রই নতুন কালেকশনের পোশাক যুক্ত করা হবে।')}
        />
      </Container>
    </section>
  );
}
