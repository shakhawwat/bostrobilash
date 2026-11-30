import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../components/common/Container';
import Button from '../components/common/Button';

export default function NotFound() {
  return (
    <div className="py-5 text-center">
      <Container>
        <div
          className="p-5 rounded-4 mx-auto"
          style={{
            maxWidth: '540px',
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)'
          }}
        >
          <h1
            className="display-3 fw-bold mb-2"
            style={{ color: 'var(--color-primary)' }}
          >
            ৪০৪
          </h1>
          <h2 className="fs-4 fw-bold mb-3">পৃষ্ঠাটি পাওয়া যায়নি</h2>
          <p className="text-muted mb-4">
            আপনি যে পৃষ্ঠাটি খুঁজছেন তা মুছে ফেলা হয়েছে অথবা ঠিকানাটি ভুল হতে পারে।
          </p>
          <Link to="/">
            <Button variant="primary">
              প্রচ্ছদে ফিরে যান
            </Button>
          </Link>
        </div>
      </Container>
    </div>
  );
}
