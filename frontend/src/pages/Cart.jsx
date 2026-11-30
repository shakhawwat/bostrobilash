import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import EmptyState from '../components/common/EmptyState';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import { ShoppingBag, Trash2, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { getImageUrl } from '../utils/imageUtils';
import { getLocalized } from '../utils/localeUtils';
import { formatNumber } from '../utils/formatters';
import api from '../services/api';

export default function Cart() {
  const { t, i18n } = useTranslation();
  const { cartItems, updateCartQuantity, removeFromCart, clearCart, saveCart } = useCart();
  const [validating, setValidating] = useState(false);
  const [cartIssues, setCartIssues] = useState([]);
  const navigate = useNavigate();

  // Validate cart on load
  useEffect(() => {
    if (cartItems.length === 0) return;

    let mounted = true;
    setValidating(true);
    setCartIssues([]);

    api.post('/cart/validate', {
      items: cartItems.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity
      }))
    })
      .then((res) => {
        if (!mounted) return;
        if (res.data?.success) {
          const { items: validatedItems, issues } = res.data.data;
          if (issues && issues.length > 0) {
            setCartIssues(issues);
          }
          if (validatedItems) {
            saveCart(validatedItems);
          }
        }
      })
      .catch((err) => {
        console.error('Cart validation error:', err);
      })
      .finally(() => {
        if (mounted) setValidating(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const subtotal = cartItems.reduce(
    (acc, item) => acc + (item.unitPrice || 0) * (item.quantity || 1),
    0
  );

  if (cartItems.length === 0) {
    return (
      <div className="pt-2 pb-4">
        <Container>
          <EmptyState
            icon={<ShoppingBag size={48} strokeWidth={1.5} />}
            title={t('cart.emptyTitle', 'আপনার ব্যাগ বর্তমানে খালি রয়েছে')}
            description={t('cart.emptyDesc', 'পোশাক দেখতে আমাদের শপ ভিজিট করুন এবং ব্যাগে যুক্ত করুন।')}
            actionText={t('cart.startShopping', 'কেনাকাটা শুরু করুন')}
            onAction={() => navigate('/shop')}
          />
        </Container>
      </div>
    );
  }

  return (
    <div className="pt-2 pb-4">
      <Container>
        <div className="d-flex justify-content-end align-items-center mb-3">
          <button
            type="button"
            className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
            onClick={clearCart}
          >
            <Trash2 size={16} /> {t('cart.clearCart', 'ব্যাগ খালি করুন')}
          </button>
        </div>

        {cartIssues.length > 0 && (
          <div className="alert alert-warning py-2 mb-4">
            <div className="d-flex align-items-center gap-2 fw-semibold">
              <AlertCircle size={18} /> {t('cart.issuesAlert', 'ব্যাগের তথ্যে পরিবর্তন এসেছে:')}
            </div>
            <ul className="mb-0 mt-1 ps-4 small">
              {cartIssues.map((issue, idx) => (
                <li key={idx}>{issue.message}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="row g-4">
          {/* Items Table */}
          <div className="col-lg-8">
            <div className="card shadow-sm border-0 rounded-3 overflow-hidden">
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th scope="col" style={{ minWidth: '220px' }}>{t('cart.item', 'পণ্য')}</th>
                      <th scope="col">{t('product.unitPrice', 'মূল্য')}</th>
                      <th scope="col" className="text-center">{t('product.quantity', 'পরিমাণ')}</th>
                      <th scope="col" className="text-end">{t('cart.total', 'মোট')}</th>
                      <th scope="col" className="text-center" style={{ width: '50px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cartItems.map((item) => {
                      const imgUrl = getImageUrl(item.image);
                      const displayTitle = getLocalized(item, 'title', i18n.language) || item.title;
                      const displaySize = (i18n.language === 'en' && item.sizeEn) ? item.sizeEn : item.size;
                      const displayColor = (i18n.language === 'en' && item.colorEn) ? item.colorEn : item.color;
                      return (
                        <tr key={`${item.productId}-${item.variantId}`}>
                          <td>
                            <div className="d-flex align-items-center gap-3">
                              <img
                                src={imgUrl}
                                alt={displayTitle}
                                className="rounded"
                                style={{ width: '64px', height: '64px', objectFit: 'cover' }}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = '/images/product-placeholder.svg';
                                }}
                              />
                              <div>
                                <Link
                                  to={`/product/${item.slug || ''}`}
                                  className="text-decoration-none fw-semibold text-dark d-block text-truncate"
                                  style={{ maxWidth: '200px' }}
                                >
                                  {displayTitle}
                                </Link>
                                <div className="small text-muted">
                                  {displaySize && <span className="me-2">{t('product.size', 'সাইজ')}: {displaySize}</span>}
                                  {displayColor && <span>{t('product.color', 'কালার')}: {displayColor}</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <Price price={item.unitPrice} />
                          </td>
                          <td className="text-center">
                            <div className="d-inline-flex align-items-center border rounded">
                              <button
                                type="button"
                                className="btn btn-sm btn-link text-dark text-decoration-none px-2 py-0"
                                onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                              >
                                -
                              </button>
                              <span className="px-2 small fw-semibold">
                                {formatNumber(item.quantity, i18n.language)}
                              </span>
                              <button
                                type="button"
                                className="btn btn-sm btn-link text-dark text-decoration-none px-2 py-0"
                                onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="text-end fw-bold">
                            <Price price={(item.unitPrice || 0) * (item.quantity || 1)} />
                          </td>
                          <td className="text-center">
                            <button
                              type="button"
                              className="btn btn-sm text-danger border-0 p-1"
                              onClick={() => removeFromCart(item.productId, item.variantId)}
                              title={t('cart.removeItem', 'পণ্যটি মুছে ফেলুন')}
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-3">
              <Link to="/shop" className="text-decoration-none text-muted small fw-semibold">
                ← {t('cart.continueShopping', 'আরও পোশাক দেখুন')}
              </Link>
            </div>
          </div>

          {/* Cart Summary */}
          <div className="col-lg-4">
            <div className="card shadow-sm border-0 rounded-3 p-4 bg-light">
              <h5 className="fw-bold mb-3 border-bottom pb-2">{t('cart.orderSummary', 'অর্ডার সামারি')}</h5>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">{t('cart.subtotal', 'উপমোট (সাবটোটাল)')}:</span>
                <span className="fw-semibold">
                  <Price price={subtotal} />
                </span>
              </div>
              <div className="d-flex justify-content-between mb-3">
                <span className="text-muted">{t('cart.deliveryFee', 'ডেলিভারি চার্জ')}:</span>
                <span className="text-muted small">{t('cart.calculatedAtCheckout', 'চেকআউট পেজে নির্ধারিত হবে')}</span>
              </div>
              <hr />
              <div className="d-flex justify-content-between mb-4">
                <strong className="fs-5">{t('cart.total', 'মোট প্রদেয়')}:</strong>
                <strong className="fs-5 text-primary">
                  <Price price={subtotal} />
                </strong>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-100 py-3 d-flex align-items-center justify-content-center gap-2"
                onClick={() => navigate('/checkout', { state: { fromCart: true } })}
              >
                {t('cart.proceedToCheckout', 'চেকআউট এগিয়ে নিন')} <ArrowRight size={18} />
              </Button>

              <div className="mt-3 text-center small text-muted d-flex align-items-center justify-content-center gap-1">
                <ShieldCheck size={16} className="text-success" /> {t('cart.codGuarantee', '১০০% নিরাপদ ক্যাশ অন ডেলিভারি')}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
