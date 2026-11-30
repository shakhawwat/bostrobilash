import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../common/Container';
import Button from '../common/Button';

export default function BrandIntroduction() {
  return (
    <section className="bb-brand-story" aria-label="বস্ত্রবিলাসের গল্প">
      <Container>
        <div className="row align-items-center g-4 g-lg-5">
          {/* Left: Brand Story Image */}
          <div className="col-12 col-md-5 text-center">
            <img
              src="/brand/amadergolpo.png"
              alt="বস্ত্রবিলাসের গল্প"
              className="bb-brand-story-img img-fluid"
              loading="lazy"
              width="600"
              height="600"
              style={{ objectFit: 'cover' }}
            />
          </div>

          {/* Right: Story Content */}
          <div className="col-12 col-md-7">
            <span
              className="fw-bold mb-2 d-inline-block"
              style={{ color: 'var(--color-secondary)', fontSize: '0.95rem' }}
            >
              আমাদের পরিচিতি
            </span>
            <h2
              className="fw-bold mb-3"
              style={{ color: 'var(--color-primary)', fontSize: '2rem' }}
            >
              বস্ত্রবিলাসের গল্প
            </h2>
            <p
              className="text-muted mb-4"
              style={{ fontSize: '1.1rem', lineHeight: '1.8' }}
            >
              ঐতিহ্য, আধুনিকতা ও নান্দনিকতার সমন্বয়ে আপনার পছন্দের পোশাকের আয়োজন নিয়ে বস্ত্রবিলাসের পথচলা। নিজের পছন্দের রং, নকশা ও পোশাকে ফুটিয়ে তুলুন আপনার নিজস্ব ব্যক্তিত্ব।
            </p>
            <Link to="/about">
              <Button variant="outline" size="md">
                আমাদের সম্পর্কে
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
