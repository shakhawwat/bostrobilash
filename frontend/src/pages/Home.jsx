import React, { useState, useEffect } from 'react';
import HeroBanner from '../components/home/HeroBanner';
import ShoppingInformation from '../components/home/ShoppingInformation';
import CategorySection from '../components/home/CategorySection';
import NewArrivals from '../components/home/NewArrivals';
import PromotionalBanner from '../components/home/PromotionalBanner';
import FeaturedProducts from '../components/home/FeaturedProducts';
import SpecialOffers from '../components/home/SpecialOffers';
import BrandIntroduction from '../components/home/BrandIntroduction';

import Loading from '../components/common/Loading';
import ErrorState from '../components/common/ErrorState';
import Container from '../components/common/Container';

import homeService from '../services/homeService';
import { shoppingInfoItems } from '../data/homePreviewData';

export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHomeData = async (signal) => {
    try {
      setLoading(true);
      setError(null);
      const res = await homeService.getHomeData(signal);
      if (res && res.success) {
        setData(res.data);
      } else {
        throw new Error('তথ্য লোড করা সম্ভব হয়নি');
      }
    } catch (err) {
      if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
        setError(err.message || 'নেটওয়ার্ক সংযোগে সমস্যা হয়েছে');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchHomeData(controller.signal);

    return () => {
      controller.abort();
    };
  }, []);

  if (loading) {
    return (
      <Container className="py-5">
        <Loading text="হোমপেজ লোড হচ্ছে..." />
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-5">
        <ErrorState
          title="হোমপেজ তথ্য লোড করা যায়নি"
          message={error}
          onRetry={() => fetchHomeData()}
        />
      </Container>
    );
  }

  if (!data) return null;

  return (
    <div className="bb-home-page">
      {/* 1. Hero Banner */}
      <HeroBanner banners={data.banners} />

      {/* 2. Shopping Information */}
      <ShoppingInformation items={shoppingInfoItems} />

      {/* 3. Shop by Category */}
      <CategorySection categories={data.categories} />

      {/* 4. New Arrivals */}
      <NewArrivals products={data.newArrivals} />

      {/* 5. Promotional Banner */}
      <PromotionalBanner />

      {/* 6. Featured Products */}
      <FeaturedProducts products={data.featured} />

      {/* 7. Special Offers */}
      <SpecialOffers products={data.discounted} />

      {/* 8. Brand Story Introduction */}
      <BrandIntroduction />
    </div>
  );
}
