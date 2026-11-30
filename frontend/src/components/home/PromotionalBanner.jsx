import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../common/Container';
import Button from '../common/Button';

export default function PromotionalBanner() {
  return (
    <section className="my-4" aria-label="প্রচারণামূলক ব্যানার">
      <Container>
        <div className="bb-promo-section">
          <h2 className="bb-promo-title">
            পছন্দের পোশাকে ফুটে উঠুক আপনার ব্যক্তিত্ব
          </h2>
          <p className="bb-promo-desc">
            ঐতিহ্য আর আধুনিকতার সমন্বয়ে বস্ত্রবিলাসের বিশেষ আয়োজন।
          </p>
          <Link to="/shop">
            <Button variant="secondary" size="lg">
              কালেকশন ঘুরে দেখুন
            </Button>
          </Link>
        </div>
      </Container>
    </section>
  );
}
