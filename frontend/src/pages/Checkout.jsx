import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import { ShieldCheck, Truck, AlertCircle, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { getImageUrl } from '../utils/imageUtils';
import { getLocalized } from '../utils/localeUtils';
import { formatNumber } from '../utils/formatters';
import api from '../services/api';
import { trackInitiateCheckout, trackPurchase } from '../services/trackingService';

export default function Checkout() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { cartItems, clearCart } = useCart();
  const navigate = useNavigate();

  // Determine if this is a direct Buy Now checkout
  const [buyNowItem] = useState(() => {
    if (location.state?.buyNowItem) {
      return location.state.buyNowItem;
    }
    if (location.state?.fromCart) {
      sessionStorage.removeItem('bb_buy_now_item');
      return null;
    }
    try {
      const stored = sessionStorage.getItem('bb_buy_now_item');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const isDirectBuy = Boolean(buyNowItem);
  const checkoutItems = isDirectBuy ? [buyNowItem] : cartItems;

  useEffect(() => {
    if (checkoutItems.length > 0) {
      trackInitiateCheckout(checkoutItems);
    }
  }, [checkoutItems.length]);

  const [deliveryZones, setDeliveryZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const [loadingZones, setLoadingZones] = useState(true);

  // Form State
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    alternativePhone: '',
    division: '',
    district: '',
    thana: '',
    fullAddress: '',
    customerNote: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => 'bb_ord_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));
  const orderCompletedRef = useRef(false);

  // Load active delivery zones
  useEffect(() => {
    let mounted = true;
    api.get('/delivery-zones')
      .then((res) => {
        if (!mounted) return;
        if (res.data?.success && res.data.data?.length > 0) {
          setDeliveryZones(res.data.data);
          setSelectedZone(res.data.data[0]);
        }
      })
      .catch((err) => {
        console.error('Delivery zones fetch error:', err);
      })
      .finally(() => {
        if (mounted) setLoadingZones(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Redirect if cart is empty and not direct buy (ONLY before order completion)
  useEffect(() => {
    if (!orderCompletedRef.current && !isDirectBuy && cartItems.length === 0) {
      navigate('/cart');
    }
  }, [isDirectBuy, cartItems, navigate]);

  const subtotal = checkoutItems.reduce(
    (acc, item) => acc + (item.unitPrice || 0) * (item.quantity || 1),
    0
  );

  const deliveryCharge = selectedZone ? selectedZone.deliveryCharge : 0;
  const totalAmount = subtotal + deliveryCharge;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (submitting || orderCompletedRef.current) return;
    setErrorMessage('');

    if (!formData.customerName.trim()) {
      setErrorMessage(t('checkout.validationName', 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।'));
      return;
    }

    if (!formData.customerPhone.trim()) {
      setErrorMessage(t('checkout.validationPhone', 'অনুগ্রহ করে মোবাইল নম্বর প্রদান করুন।'));
      return;
    }

    const phoneClean = formData.customerPhone.trim();
    const phoneRegex = /^01[3-9]\d{8}$/;
    if (!phoneRegex.test(phoneClean)) {
      setErrorMessage(t('checkout.validationPhoneInvalid', 'অনুগ্রহ করে সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর প্রদান করুন (যেমন: 017XXXXXXXX)'));
      return;
    }

    if (!formData.fullAddress.trim()) {
      setErrorMessage(t('checkout.validationAddress', 'অনুগ্রহ করে আপনার সম্পূর্ণ ডেলিভারি ঠিকানা দিন।'));
      return;
    }

    if (!selectedZone) {
      setErrorMessage(t('checkout.validationZone', 'অনুগ্রহ করে ডেলিভারি এলাকা নির্বাচন করুন।'));
      return;
    }

    if (checkoutItems.length === 0) {
      setErrorMessage(t('checkout.validationEmpty', 'চেকআউট করার জন্য কোনো পণ্য পাওয়া যায়নি।'));
      return;
    }

    setSubmitting(true);

    try {
      const orderPayload = {
        customerName: formData.customerName.trim(),
        customerPhone: formData.customerPhone.trim(),
        alternativePhone: formData.alternativePhone.trim(),
        deliveryAddress: {
          division: formData.division.trim(),
          district: formData.district.trim(),
          thana: formData.thana.trim(),
          fullAddress: formData.fullAddress.trim()
        },
        deliveryZoneId: selectedZone._id,
        customerNote: formData.customerNote.trim(),
        items: checkoutItems.map((item) => ({
          productId: item.productId,
          variantId: item.variantId || item.productId,
          quantity: item.quantity
        })),
        idempotencyKey
      };

      const res = await api.post('/orders', orderPayload);

      if (res.data?.success && res.data.data) {
        const orderData = res.data.data;
        orderCompletedRef.current = true;

        // Persist order in sessionStorage so page refresh on OrderSuccess preserves order & memo
        try {
          sessionStorage.setItem('bb_last_order', JSON.stringify(orderData));
        } catch {}

        if (isDirectBuy) {
          sessionStorage.removeItem('bb_buy_now_item');
          // Important: Existing cart items in localStorage ('bb_cart_v1') are preserved!
        } else {
          clearCart();
        }

        // Track purchase event with deduplication
        trackPurchase(orderData);

        navigate('/order-success', {
          state: { order: orderData },
          replace: true
        });
      } else {
        setErrorMessage(res.data?.message || t('checkout.orderFailed', 'অর্ডার সম্পন্ন করা যায়নি।'));
        setSubmitting(false);
      }
    } catch (err) {
      console.error('Checkout error:', err);
      const msg = err.response?.data?.message || t('checkout.serverError', 'সার্ভারে সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      setErrorMessage(msg);
      // Generate a new idempotency key on failure so the user can safely retry
      setIdempotencyKey('bb_ord_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));
      setSubmitting(false);
    }
  };

  if (checkoutItems.length === 0) return null;

  return (
    <div className="pt-2 pb-4">
      <Container>
        {errorMessage && (
          <div className="alert alert-danger py-2 mb-4 d-flex align-items-center gap-2">
            <AlertCircle size={18} /> {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmitOrder}>
          <div className="row g-4">
            {/* Left Column: Customer & Delivery Details */}
            <div className="col-lg-7">
              <div className="card shadow-sm border-0 rounded-3 p-4 mb-4">
                <h5 className="fw-bold mb-3 border-bottom pb-2">{t('checkout.customerInfo', '১. আপনার তথ্য')}</h5>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label small fw-semibold">
                      {t('checkout.fullName', 'আপনার নাম')} <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="customerName"
                      placeholder={i18n.language === 'en' ? 'e.g. Abdullah Al Mamun' : 'যেমন: মোঃ আব্দুল্লাহ'}
                      value={formData.customerName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">
                      {t('checkout.phone', 'মোবাইল নম্বর (১১ ডিজিট)')} <span className="text-danger">*</span>
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      name="customerPhone"
                      placeholder="01XXXXXXXXX"
                      value={formData.customerPhone}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">
                      {t('checkout.altPhone', 'বিকল্প মোবাইল নম্বর (ঐচ্ছিক)')}
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      name="alternativePhone"
                      placeholder="01XXXXXXXXX"
                      value={formData.alternativePhone}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <h5 className="fw-bold mt-4 mb-3 border-bottom pb-2">{t('checkout.deliveryAddress', '২. ডেলিভারি এলাকা ও ঠিকানা')}</h5>
                
                {/* Delivery Zone Radio Selection */}
                <div className="mb-3">
                  <label className="form-label small fw-semibold d-block">
                    {t('checkout.selectZone', 'ডেলিভারি এলাকা নির্বাচন করুন')} <span className="text-danger">*</span>
                  </label>
                  {loadingZones ? (
                    <Loading text={t('checkout.loadingZones', 'এলাকা লোড হচ্ছে...')} />
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {deliveryZones.map((zone) => {
                        const zoneName = getLocalized(zone, 'name', i18n.language) || zone.name;
                        const zoneDelivery = getLocalized(zone, 'estimatedDelivery', i18n.language) || zone.estimatedDelivery;
                        return (
                          <div
                            key={zone._id}
                            className={`p-3 border rounded-3 cursor-pointer d-flex align-items-center justify-content-between ${
                              selectedZone?._id === zone._id ? 'border-primary bg-light' : ''
                            }`}
                            onClick={() => setSelectedZone(zone)}
                            style={{ cursor: 'pointer' }}
                          >
                            <div className="form-check d-flex align-items-center gap-2 m-0">
                              <input
                                className="form-check-input"
                                type="radio"
                                name="deliveryZone"
                                id={`zone-${zone._id}`}
                                checked={selectedZone?._id === zone._id}
                                onChange={() => setSelectedZone(zone)}
                              />
                              <label className="form-check-label fw-semibold cursor-pointer" htmlFor={`zone-${zone._id}`}>
                                {zoneName}
                                {zoneDelivery && (
                                  <span className="badge bg-secondary ms-2 fw-normal small">
                                    {zoneDelivery}
                                  </span>
                                )}
                              </label>
                            </div>
                            <span className="fw-bold text-primary">
                              <Price price={zone.deliveryCharge} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">{t('checkout.division', 'বিভাগ')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="division"
                      placeholder={i18n.language === 'en' ? 'Dhaka' : 'ঢাকা'}
                      value={formData.division}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">{t('checkout.district', 'জেলা')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="district"
                      placeholder={i18n.language === 'en' ? 'Dhaka' : 'ঢাকা'}
                      value={formData.district}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">{t('checkout.thana', 'উপজেলা / থানা')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="thana"
                      placeholder={i18n.language === 'en' ? 'Mirpur' : 'মিরপুর'}
                      value={formData.thana}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">
                      {t('checkout.fullAddress', 'সম্পূর্ণ ডেলিভারি ঠিকানা')} <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      name="fullAddress"
                      rows="2"
                      placeholder={i18n.language === 'en' ? 'House no, Road no, Detailed address...' : 'বাড়ি নং, রোড নং, এলাকা বিস্তারিত লিখুন...'}
                      value={formData.fullAddress}
                      onChange={handleInputChange}
                      required
                    ></textarea>
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">
                      {t('checkout.customerNote', 'অতিরিক্ত নোট বা নির্দেশনা (ঐচ্ছিক)')}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="customerNote"
                      placeholder={i18n.language === 'en' ? 'Delivery instructions or preferred timing...' : 'ডেলিভারির সময় বা বিশেষ নির্দেশনা...'}
                      value={formData.customerNote}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <h5 className="fw-bold mt-4 mb-3 border-bottom pb-2">{t('checkout.paymentMethod', '৩. পেমেন্ট পদ্ধতি')}</h5>
                <div className="p-3 border rounded-3 bg-light d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-2">
                    <input
                      type="radio"
                      id="cod"
                      name="paymentMethod"
                      checked
                      readOnly
                      className="form-check-input"
                    />
                    <label htmlFor="cod" className="form-check-label fw-bold">
                      {t('checkout.codTitle', 'ক্যাশ অন ডেলিভারি (Cash on Delivery)')}
                    </label>
                  </div>
                  <span className="badge bg-success small">{t('checkout.codSubtitle', 'পণ্য হাতে পেয়ে মূল্য পরিশোধ')}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="col-lg-5">
              <div className="card shadow-sm border-0 rounded-3 p-4 bg-light position-sticky" style={{ top: '90px' }}>
                <h5 className="fw-bold mb-3 border-bottom pb-2 d-flex align-items-center justify-content-between">
                  <span>{t('checkout.orderReview', 'অর্ডার পর্যালোচনা')} ({formatNumber(checkoutItems.length, i18n.language)} {t('checkout.itemsCount', 'টি পণ্য')})</span>
                  {isDirectBuy && (
                    <span
                      className="badge px-2 py-1"
                      style={{
                        backgroundColor: 'rgba(217, 194, 154, 0.2)',
                        color: 'var(--store-accent, #D9C29A)',
                        border: '1px solid var(--store-accent, #D9C29A)',
                        fontSize: '0.75rem'
                      }}
                    >
                      {t('product.buyNow', 'এখনই কিনুন')}
                    </span>
                  )}
                </h5>

                <div className="mb-3 overflow-auto" style={{ maxHeight: '280px' }}>
                  {checkoutItems.map((item) => {
                    const imgUrl = getImageUrl(item.image);
                    const displayTitle = getLocalized(item, 'title', i18n.language) || item.title;
                    const displaySize = (i18n.language === 'en' && item.sizeEn) ? item.sizeEn : item.size;
                    const displayColor = (i18n.language === 'en' && item.colorEn) ? item.colorEn : item.color;
                    return (
                      <div key={`${item.productId}-${item.variantId}`} className="d-flex align-items-center gap-3 py-2 border-bottom">
                        <img
                          src={imgUrl}
                          alt={displayTitle}
                          className="rounded"
                          style={{ width: '48px', height: '48px', objectFit: 'cover' }}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = '/images/product-placeholder.svg';
                          }}
                        />
                        <div className="flex-grow-1">
                          <div className="fw-semibold text-truncate small" style={{ maxWidth: '180px' }}>
                            {displayTitle}
                          </div>
                          <div className="small text-muted">
                            {displaySize && <span className="me-2">{t('product.size', 'সাইজ')}: {displaySize}</span>}
                            {displayColor && <span className="me-2">{t('product.color', 'কালার')}: {displayColor}</span>}
                            <span>{t('product.quantity', 'পরিমাণ')}: {formatNumber(item.quantity, i18n.language)}</span>
                          </div>
                        </div>
                        <div className="text-end small fw-bold">
                          <Price price={(item.unitPrice || 0) * (item.quantity || 1)} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">{t('cart.subtotal', 'উপমোট (সাবটোটাল)')}:</span>
                  <span className="fw-semibold">
                    <Price price={subtotal} />
                  </span>
                </div>

                <div className="d-flex justify-content-between mb-3">
                  <span className="text-muted">{t('cart.deliveryFee', 'ডেলিভারি চার্জ')}:</span>
                  <span className="fw-semibold">
                    <Price price={deliveryCharge} />
                  </span>
                </div>

                <hr />

                <div className="d-flex justify-content-between mb-4">
                  <strong className="fs-5">{t('checkout.totalPayable', 'সর্বমোট প্রদেয়')}:</strong>
                  <strong className="fs-5 text-primary">
                    <Price price={totalAmount} />
                  </strong>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-100 py-3 d-flex align-items-center justify-content-center gap-2 fw-bold"
                  disabled={submitting}
                >
                  {submitting ? (
                    t('checkout.processing', 'অর্ডার প্রসেসিং হচ্ছে...')
                  ) : (
                    <>
                      <CheckCircle2 size={20} /> {t('checkout.confirmOrder', 'অর্ডার কনফার্ম করুন')}
                    </>
                  )}
                </Button>

                <div className="mt-3 text-center small text-muted d-flex align-items-center justify-content-center gap-1">
                  <ShieldCheck size={16} className="text-success" /> {t('checkout.securityNotice', 'আপনার তথ্যের সর্বোচ্চ নিরাপত্তা নিশ্চিত করা হয়')}
                </div>
              </div>
            </div>
          </div>
        </form>
      </Container>
    </div>
  );
}
