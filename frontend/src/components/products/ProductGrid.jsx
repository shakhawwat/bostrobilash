import React from 'react';
import ProductCard from './ProductCard';
import EmptyState from '../common/EmptyState';

export default function ProductGrid({
  products = [],
  emptyTitle = 'কোনো পণ্য পাওয়া যায়নি',
  emptyDescription = 'শীঘ্রই নতুন পণ্য যুক্ত করা হবে।'
}) {
  if (!products || products.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="row g-3 g-md-4">
      {products.map((product) => (
        <div
          key={product.id || product.slug}
          className="col-6 col-md-4 col-lg-3 d-flex align-items-stretch"
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}
