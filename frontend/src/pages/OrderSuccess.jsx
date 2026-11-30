import React, { useState, useEffect } from 'react';
import { useLocation, Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import {
  CheckCircle,
  Truck,
  Download,
  Printer,
  ShoppingBag,
  ShieldCheck,
  Calendar,
  User,
  Phone,
  MapPin,
  Clock
} from 'lucide-react';
import { getImageUrl } from '../utils/imageUtils';
import { getLocalized } from '../utils/localeUtils';
import { formatNumber } from '../utils/formatters';
import CONTACT_CONFIG from '../config/contactConfig';
import api from '../services/api';

const STATUS_LABELS_BN = {
  pending: 'অর্ডার গ্রহণ করা হয়েছে (Pending)',
  confirmed: 'অর্ডার নিশ্চিত হয়েছে (Confirmed)',
  processing: 'প্রস্তুত করা হচ্ছে (Processing)',
  packed: 'প্যাকেজিং সম্পন্ন (Packed)',
  shipped: 'কুরিয়ারে পাঠানো হয়েছে (Shipped)',
  delivered: 'ডেলিভারি সম্পন্ন (Delivered)',
  cancelled: 'অর্ডার বাতিল (Cancelled)',
  returned: 'পণ্য ফেরত এসেছে (Returned)'
};

const STATUS_LABELS_EN = {
  pending: 'Order Placed (Pending)',
  confirmed: 'Order Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Order Cancelled',
  returned: 'Returned'
};

export default function OrderSuccess() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [order, setOrder] = useState(() => {
    if (location.state?.order) {
      return location.state.order;
    }
    try {
      const stored = sessionStorage.getItem('bb_last_order');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // Fallback: If not in state/sessionStorage, attempt recovery from query params
  useEffect(() => {
    if (!order) {
      const orderNumber = searchParams.get('orderNumber');
      const token = searchParams.get('token');
      const phone = searchParams.get('phone');

      if (orderNumber && (token || phone)) {
        setLoading(true);
        api
          .get(`/orders/${orderNumber}`, {
            params: { token, phone }
          })
          .then((res) => {
            if (res.data?.success && res.data.data) {
              setOrder(res.data.data);
              try {
                sessionStorage.setItem('bb_last_order', JSON.stringify(res.data.data));
              } catch {}
            } else {
              setFetchError(t('orderSuccess.fetchError', 'অর্ডারের তথ্য পাওয়া যায়নি।'));
            }
          })
          .catch(() => {
            setFetchError(t('orderSuccess.fetchFail', 'অর্ডারের তথ্য লোড করা সম্ভব হয়নি।'));
          })
          .finally(() => {
            setLoading(false);
          });
      }
    }
  }, [order, searchParams, t]);

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';
  const baseUrl = apiBase.startsWith('http') ? new URL(apiBase).origin : '';

  const getMemoUrl = (download = false) => {
    if (!order) return '#';
    const params = new URLSearchParams();
    if (order.accessToken) params.set('token', order.accessToken);
    if (order.customerPhone) params.set('phone', order.customerPhone);
    params.set('lang', i18n.language || 'bn');
    if (download) params.set('download', '1');
    return `${baseUrl}/api/v1/orders/${order.orderNumber}/memo?${params.toString()}`;
  };

  const handlePrintMemo = () => {
    window.print();
  };

  const handleDownloadMemo = () => {
    const url = getMemoUrl(true);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('download', `Bostrobilash-Memo-${order.orderNumber}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'bn-BD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Loading text={t('orderSuccess.loadingText', 'অর্ডার তথ্য লোড হচ্ছে...')} />
      </Container>
    );
  }

  if (!order) {
    return (
      <Container className="py-5 text-center" style={{ maxWidth: '600px' }}>
        <div className="card p-4 border-0 shadow-sm rounded-3">
          <h4 className="fw-bold mb-3">{t('orderSuccess.notFoundTitle', 'কোনো সক্রিয় অর্ডার খুঁজে পাওয়া যায়নি')}</h4>
          <p className="text-muted mb-4">
            {fetchError || t('orderSuccess.notFoundDesc', 'আপনার সাম্প্রতিক অর্ডারের তথ্য ইতিমধ্যে প্রসেস করা হয়েছে অথবা সেশন শেষ হয়েছে।')}
          </p>
          <div className="d-flex gap-2 justify-content-center flex-wrap">
            <Link to="/track-order">
              <Button variant="buy-now" className="bb-memo-btn">
                {t('orderSuccess.trackOrder', 'অর্ডার ট্র্যাক করুন')}
              </Button>
            </Link>
            <Link to="/shop">
              <Button variant="buy-now" className="bb-memo-btn">
                {t('orderSuccess.continueShopping', 'কেনাকাটা চালিয়ে যান')}
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  const memoNumber = order.memoNumber || `BB-M-${order.orderNumber}`;
  const statusDict = i18n.language === 'en' ? STATUS_LABELS_EN : STATUS_LABELS_BN;
  const statusLabel = statusDict[order.orderStatus] || order.orderStatus || (i18n.language === 'en' ? 'Order Placed (Pending)' : 'অর্ডার গ্রহণ করা হয়েছে (Pending)');

  return (
    <div className="py-4 py-md-5 bb-order-success-page">
      <Container style={{ maxWidth: '860px' }}>
        {/* Success Header (Non-print) */}
        <div className="text-center mb-4 mb-md-5 no-print">
          <div
            className="d-inline-flex p-3 rounded-circle mb-3"
            style={{ backgroundColor: 'rgba(134, 239, 172, 0.15)', color: 'var(--store-success, #86EFAC)' }}
          >
            <CheckCircle size={56} />
          </div>
          <h2 className="fw-bold mb-2 text-white">{t('orderSuccess.title', 'আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে!')}</h2>
          <p className="text-muted small mb-3">
            {t('orderSuccess.subtitle', 'বস্ত্রবিলাসের সাথে থাকার জন্য ধন্যবাদ। শীঘ্রই আমাদের প্রতিনিধি কনফার্মেশনের জন্য কল করবেন।')}
          </p>

          <div className="d-flex flex-wrap gap-2 justify-content-center align-items-center mb-3">
            <span className="badge px-3 py-2 bg-dark border border-secondary text-light font-monospace small">
              {i18n.language === 'en' ? 'Order No: ' : 'অর্ডার নং: '}
              <strong className="text-warning">{order.orderNumber}</strong>
            </span>
            <span className="badge px-3 py-2 bg-dark border border-secondary text-light font-monospace small">
              {i18n.language === 'en' ? 'Memo No: ' : 'মেমো নং: '}
              <strong className="text-warning">{memoNumber}</strong>
            </span>
            <span className="badge px-3 py-2 bg-warning-subtle text-warning border border-warning-subtle small">
              {statusLabel}
            </span>
          </div>

          {/* Action Buttons Top Bar */}
          <div className="d-flex flex-wrap gap-2 justify-content-center mt-3 bb-memo-actions">
            <Button
              variant="buy-now"
              size="md"
              className="bb-memo-btn d-flex align-items-center gap-2"
              onClick={handleDownloadMemo}
            >
              <Download size={18} /> {t('orderSuccess.downloadMemo', 'অর্ডার মেমো ডাউনলোড করুন')}
            </Button>

            <Button
              variant="buy-now"
              size="md"
              className="bb-memo-btn d-flex align-items-center gap-2"
              onClick={handlePrintMemo}
            >
              <Printer size={18} /> {t('orderSuccess.printMemo', 'মেমো প্রিন্ট করুন')}
            </Button>

            <Link to={`/track-order?orderId=${order.orderNumber}&phone=${order.customerPhone}`}>
              <Button
                variant="buy-now"
                size="md"
                className="bb-memo-btn d-flex align-items-center gap-2"
              >
                <Truck size={18} /> {t('orderSuccess.trackOrder', 'অর্ডার ট্র্যাক করুন')}
              </Button>
            </Link>

            <Link to="/shop">
              <Button
                variant="buy-now"
                size="md"
                className="bb-memo-btn d-flex align-items-center gap-2"
              >
                <ShoppingBag size={18} /> {t('orderSuccess.continueShopping', 'কেনাকাটা চালিয়ে যান')}
              </Button>
            </Link>
          </div>
        </div>

        {/* Clean, Official Printable Order Memo Box (White Background with Black Text) */}
        <div className="bb-printable-memo card border-0 shadow rounded-3 p-4 p-md-5 mb-4" style={{ backgroundColor: '#FFFFFF', color: '#1A1A1A' }}>
          {/* Memo Header */}
          <div className="d-flex flex-wrap justify-content-between align-items-center border-bottom pb-4 mb-4 gap-3">
            <div className="d-flex align-items-center gap-3">
              <img
                src={getImageUrl('/brand/logo.png')}
                alt="বস্ত্রবিলাস লোগো"
                style={{ width: '56px', height: '56px', objectFit: 'contain' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = getImageUrl('/brand/3D Logo.png');
                }}
              />
              <div>
                <h1 className="h3 fw-bold mb-0" style={{ color: '#650D23', fontFamily: "'Hind Siliguri', sans-serif" }}>
                  {i18n.language === 'en' ? 'Bostrobilash' : 'বস্ত্রবিলাস'}
                </h1>
                <div className="small fw-semibold" style={{ color: '#C49B55' }}>
                  {i18n.language === 'en' ? 'Luxury in Every Thread' : 'আভিজাত্যের প্রতিটি বুনন'}
                </div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {i18n.language === 'en' ? 'Phone' : 'ফোন'}: {CONTACT_CONFIG.phone.display} | {i18n.language === 'en' ? 'WhatsApp' : 'হোয়াটসঅ্যাপ'}: {CONTACT_CONFIG.whatsapp.display}
                </div>
              </div>
            </div>

            <div className="text-md-end">
              <div className="h5 fw-bold mb-1" style={{ color: '#650D23' }}>
                {i18n.language === 'en' ? 'Order Memo' : 'অর্ডার মেমো'}
              </div>
              <div className="small text-muted">
                {i18n.language === 'en' ? 'Memo No: ' : 'মেমো নং: '}
                <strong style={{ color: '#650D23' }}>{memoNumber}</strong>
              </div>
              <div className="small text-muted">
                {i18n.language === 'en' ? 'Order No: ' : 'অর্ডার নং: '}
                <strong>{order.orderNumber}</strong>
              </div>
              <div className="small text-muted">
                {i18n.language === 'en' ? 'Date: ' : 'তারিখ: '}
                <strong>{formatDate(order.createdAt)}</strong>
              </div>
            </div>
          </div>

          {/* Customer & Order Metadata Grid */}
          <div className="row g-3 mb-4">
            <div className="col-12 col-md-6">
              <div
                className="bb-memo-panel p-3 rounded-2 h-100"
                style={{
                  backgroundColor: '#303030',
                  border: '1px solid #454545',
                  color: '#F5F5F5'
                }}
              >
                <div
                  className="bb-memo-panel-heading text-uppercase fw-bold small mb-2"
                  style={{ color: '#D9C29A', letterSpacing: '0.5px' }}
                >
                  {i18n.language === 'en' ? 'Customer Details' : 'গ্রাহকের বিবরণ'}
                </div>
                <div className="small lh-base" style={{ color: '#F5F5F5' }}>
                  <div>
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Name:' : 'নাম:'}</strong>{' '}
                    <span>{order.customerName}</span>
                  </div>
                  <div>
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Mobile:' : 'মোবাইল:'}</strong>{' '}
                    <span>{order.customerPhone}</span>
                  </div>
                  {order.alternativePhone && (
                    <div>
                      <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Alt Phone:' : 'বিকল্প ফোন:'}</strong>{' '}
                      <span>{order.alternativePhone}</span>
                    </div>
                  )}
                  <div>
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Address:' : 'ঠিকানা:'}</strong>{' '}
                    <span>
                      {order.deliveryAddress?.fullAddress}
                      {order.deliveryAddress?.thana ? `, ${order.deliveryAddress.thana}` : ''}
                      {order.deliveryAddress?.district ? `, ${order.deliveryAddress.district}` : ''}
                    </span>
                  </div>
                  <div>
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Delivery Zone:' : 'ডেলিভারি এলাকা:'}</strong>{' '}
                    <span>{order.deliveryZone?.name || (i18n.language === 'en' ? 'Standard' : 'স্ট্যান্ডার্ড')}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-6">
              <div
                className="bb-memo-panel p-3 rounded-2 h-100"
                style={{
                  backgroundColor: '#303030',
                  border: '1px solid #454545',
                  color: '#F5F5F5'
                }}
              >
                <div
                  className="bb-memo-panel-heading text-uppercase fw-bold small mb-2"
                  style={{ color: '#D9C29A', letterSpacing: '0.5px' }}
                >
                  {i18n.language === 'en' ? 'Payment & Order Status' : 'পেমেন্ট ও অর্ডারের অবস্থা'}
                </div>
                <div className="small lh-base" style={{ color: '#F5F5F5' }}>
                  <div className="mb-1">
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Payment Method:' : 'পেমেন্ট পদ্ধতি:'}</strong>{' '}
                    <span
                      className="badge px-2 py-1"
                      style={{
                        backgroundColor: 'rgba(217, 194, 154, 0.18)',
                        color: '#D9C29A',
                        border: '1px solid rgba(217, 194, 154, 0.35)'
                      }}
                    >
                      {i18n.language === 'en' ? 'Cash on Delivery (COD)' : 'ক্যাশ অন ডেলিভারি (COD)'}
                    </span>
                  </div>
                  <div>
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Payment Status:' : 'পেমেন্ট অবস্থা:'}</strong>{' '}
                    <span>
                      {order.paymentStatus === 'paid'
                        ? (i18n.language === 'en' ? 'Paid' : 'পরিশোধিত')
                        : (i18n.language === 'en' ? 'Unpaid (Pay on Delivery)' : 'অপরিশোধিত (পণ্য পেয়ে পরিশোধ)')}
                    </span>
                  </div>
                  <div>
                    <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Order Status:' : 'অর্ডারের অবস্থা:'}</strong>{' '}
                    <span className="fw-semibold" style={{ color: '#F87171' }}>{statusLabel}</span>
                  </div>
                  {order.customerNote && (
                    <div className="mt-1">
                      <strong className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Special Note:' : 'বিশেষ নোট:'}</strong>{' '}
                      <em>{order.customerNote}</em>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Product Items Table */}
          <div className="table-responsive mb-4">
            <table className="table align-middle mb-0" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAF8F5', borderBottom: '2px solid #E5E7EB' }}>
                  <th style={{ width: '40px', color: '#650D23' }} className="text-center">#</th>
                  <th style={{ color: '#650D23' }}>{i18n.language === 'en' ? 'Product Details' : 'পোশাকের বিবরণ'}</th>
                  <th style={{ color: '#650D23' }} className="text-center">{i18n.language === 'en' ? 'Size / Color' : 'সাইজ / কালার'}</th>
                  <th style={{ color: '#650D23' }} className="text-end">{i18n.language === 'en' ? 'Unit Price' : 'একক মূল্য'}</th>
                  <th style={{ color: '#650D23' }} className="text-center">{i18n.language === 'en' ? 'Quantity' : 'পরিমাণ'}</th>
                  <th style={{ color: '#650D23' }} className="text-end">{i18n.language === 'en' ? 'Total Price' : 'মোট মূল্য'}</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((item, index) => {
                  const imgUrl = getImageUrl(item.image);
                  const displayTitle = getLocalized(item, 'title', i18n.language) || item.title;
                  return (
                    <tr key={index} style={{ borderBottom: '1px solid #EEEEEE' }}>
                      <td className="text-center text-muted small">{formatNumber(index + 1, i18n.language)}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img
                            src={imgUrl}
                            alt={displayTitle}
                            className="rounded"
                            style={{ width: '42px', height: '42px', objectFit: 'cover', border: '1px solid #E5E7EB' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/images/product-placeholder.svg';
                            }}
                          />
                          <div>
                            <div className="fw-semibold text-dark small">{displayTitle}</div>
                            {item.sku && <div className="text-muted font-monospace" style={{ fontSize: '0.75rem' }}>SKU: {item.sku}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="text-center small text-dark">
                        {[item.size, item.color].filter(Boolean).join(' / ') || '-'}
                      </td>
                      <td className="text-end small text-dark">
                        <Price price={item.unitPrice} />
                      </td>
                      <td className="text-center small text-dark fw-bold">
                        {formatNumber(item.quantity, i18n.language)}
                      </td>
                      <td className="text-end fw-semibold text-dark small">
                        <Price price={item.totalPrice || (item.unitPrice * item.quantity)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div className="row justify-content-end mb-4">
            <div className="col-12 col-md-6 col-lg-5">
              <div
                className="bb-memo-pricing p-3 rounded-2"
                style={{
                  backgroundColor: '#303030',
                  border: '1px solid #454545',
                  color: '#F5F5F5'
                }}
              >
                <div className="d-flex justify-content-between mb-2 small">
                  <span className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Subtotal:' : 'উপমোট (সাবটোটাল):'}</span>
                  <span style={{ color: '#F5F5F5' }}>
                    <Price poisha={order.subtotal} price={order.subtotal} />
                  </span>
                </div>
                <div className="d-flex justify-content-between mb-2 small">
                  <span className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Delivery Charge:' : 'ডেলিভারি চার্জ:'}</span>
                  <span style={{ color: '#F5F5F5' }}>
                    <Price poisha={order.deliveryCharge} price={order.deliveryCharge} />
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="d-flex justify-content-between mb-2 small" style={{ color: '#F87171' }}>
                    <span className="bb-memo-panel-label" style={{ color: '#D4D4D4' }}>{i18n.language === 'en' ? 'Discount:' : 'ছাড় (ডিসকাউন্ট):'}</span>
                    <span>- <Price poisha={order.discount} price={order.discount} /></span>
                  </div>
                )}
                <div
                  className="bb-memo-grand-total d-flex justify-content-between pt-2 border-top fw-bold fs-6"
                  style={{
                    color: '#D9C29A',
                    borderColor: '#454545'
                  }}
                >
                  <span>{i18n.language === 'en' ? 'Total Payable:' : 'সর্বমোট প্রদেয়:'}</span>
                  <Price poisha={order.totalAmount} price={order.totalAmount} />
                </div>
              </div>
            </div>
          </div>

          {/* Memo Footer Note */}
          <div className="border-top pt-3 text-center text-muted small lh-base">
            <div>
              {i18n.language === 'en'
                ? 'Thank you for shopping with Bostrobilash. Please pay full amount upon delivery.'
                : 'বস্ত্রবিলাসের সঙ্গে থাকার জন্য ধন্যবাদ। পণ্য গ্রহণের সময় সর্বমোট মূল্য পরিশোধ করুন।'}
            </div>
            <div style={{ fontSize: '0.75rem' }}>
              {i18n.language === 'en'
                ? `This is a computer-generated order memo. For any assistance: ${CONTACT_CONFIG.phone.display} | Email: ${CONTACT_CONFIG.email.display}`
                : `এটি একটি কম্পিউটার-জেনারেটেড অর্ডার মেমো। কোনো সহায়তার জন্য যোগাযোগ করুন: ${CONTACT_CONFIG.phone.display} | ইমেইল: ${CONTACT_CONFIG.email.display}`}
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="d-flex flex-wrap gap-2 justify-content-center no-print pb-4 bb-memo-actions">
          <Button
            variant="buy-now"
            size="lg"
            className="bb-memo-btn d-flex align-items-center gap-2 px-4"
            onClick={handleDownloadMemo}
          >
            <Download size={20} /> {t('orderSuccess.downloadMemo', 'অর্ডার মেমো ডাউনলোড করুন')}
          </Button>

          <Button
            variant="buy-now"
            size="lg"
            className="bb-memo-btn d-flex align-items-center gap-2 px-4"
            onClick={handlePrintMemo}
          >
            <Printer size={20} /> {t('orderSuccess.printMemo', 'মেমো প্রিন্ট করুন')}
          </Button>

          <Link to={`/track-order?orderId=${order.orderNumber}&phone=${order.customerPhone}`}>
            <Button
              variant="buy-now"
              size="lg"
              className="bb-memo-btn d-flex align-items-center gap-2 px-4"
            >
              <Truck size={20} /> {t('orderSuccess.trackOrder', 'অর্ডার ট্র্যাক করুন')}
            </Button>
          </Link>

          <Link to="/shop">
            <Button
              variant="buy-now"
              size="lg"
              className="bb-memo-btn d-flex align-items-center gap-2 px-4"
            >
              <ShoppingBag size={20} /> {t('orderSuccess.continueShopping', 'কেনাকাটা চালিয়ে যান')}
            </Button>
          </Link>
        </div>
      </Container>
    </div>
  );
}
