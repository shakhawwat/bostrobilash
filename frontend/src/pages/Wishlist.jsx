import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import EmptyState from '../components/common/EmptyState';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { getImageUrl } from '../utils/imageUtils';
import { getLocalized } from '../utils/localeUtils';

export default function Wishlist() {
  const { t, i18n } = useTranslation();
  const { wishlistItems, toggleWishlist } = useCart();
  const navigate = useNavigate();

  if (wishlistItems.length === 0) {
    return (
      <div className="pt-2 pb-4">
        <Container>
          <EmptyState
            icon={<Heart size={48} strokeWidth={1.5} />}
            title={t('wishlist.emptyTitle', 'আপনার পছন্দের তালিকা খালি')}
            description={t('wishlist.emptyDesc', 'পছন্দের পোশাকগুলো সংরক্ষণ করতে পণ্যের হার্ট আইকনে ক্লিক করুন।')}
            actionText={t('wishlist.explore', 'পোশাক দেখুন')}
            onAction={() => navigate('/shop')}
          />
        </Container>
      </div>
    );
  }

  return (
    <div className="pt-2 pb-4">
      <Container>
        <div className="row g-4">
          {wishlistItems.map((product) => {
            const rawImage = (product.images && product.images.length > 0)
              ? product.images[0]
              : (product.image || '/images/product-placeholder.svg');
            const imageUrl = getImageUrl(rawImage);
            const displayName = getLocalized(product, 'name', i18n.language) || product.name;
            const displayCat = getLocalized(product, 'categoryName', i18n.language) || product.categoryName;

            return (
              <div key={product._id || product.id} className="col-6 col-md-4 col-lg-3">
                <div className="card h-100 border-0 shadow-sm rounded-3 overflow-hidden position-relative">
                  <button
                    type="button"
                    className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2 rounded-circle p-1 shadow-sm"
                    onClick={() => toggleWishlist(product)}
                    title={t('product.removeFromWishlist', 'তালিকা থেকে মুছুন')}
                    style={{ zIndex: 2 }}
                  >
                    <Trash2 size={16} />
                  </button>

                  <Link to={`/product/${product.slug || ''}`}>
                    <img
                      src={imageUrl}
                      alt={displayName}
                      className="card-img-top"
                      style={{ height: '260px', objectFit: 'cover' }}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/product-placeholder.svg';
                      }}
                    />
                  </Link>

                  <div className="card-body p-3 d-flex flex-column justify-content-between">
                    <div>
                      {displayCat && (
                        <div className="text-muted small mb-1">{displayCat}</div>
                      )}
                      <h6 className="card-title fw-bold mb-2">
                        <Link
                          to={`/product/${product.slug || ''}`}
                          className="text-dark text-decoration-none text-truncate d-block"
                        >
                          {displayName}
                        </Link>
                      </h6>
                      <div className="mb-3">
                        <Price
                          price={product.salePrice || product.regularPrice}
                          originalPrice={product.salePrice ? product.regularPrice : null}
                        />
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      className="w-100 d-flex align-items-center justify-content-center gap-1"
                      onClick={() => navigate(`/product/${product.slug || ''}`)}
                    >
                      <ShoppingBag size={16} /> {t('product.viewDetails', 'বিবরণ দেখুন')}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </div>
  );
}
