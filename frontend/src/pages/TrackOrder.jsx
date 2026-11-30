import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import Price from '../components/common/Price';
import Button from '../components/common/Button';
import Loading from '../components/common/Loading';
import { Truck, Search, CheckCircle2, Clock, AlertCircle, PackageCheck, AlertTriangle, Phone, MessageCircle, Mail } from 'lucide-react';
import { getImageUrl } from '../utils/imageUtils';
import { getLocalized } from '../utils/localeUtils';
import { formatNumber } from '../utils/formatters';
import CONTACT_CONFIG from '../config/contactConfig';
import api from '../services/api';

const STATUS_LABELS_BN = {
  pending: 'অর্ডার গ্রহণ করা হয়েছে',
  confirmed: 'অর্ডার নিশ্চিত হয়েছে',
  processing: 'প্রস্তুত করা হচ্ছে',
  packed: 'প্যাকেজিং সম্পন্ন',
  shipped: 'কুরিয়ারে পাঠানো হয়েছে',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'অর্ডার বাতিল',
  returned: 'পণ্য ফেরত এসেছে'
};

const STATUS_LABELS_EN = {
  pending: 'Order Placed',
  confirmed: 'Order Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned'
};

const PROGRESS_STEPS_BN = [
  { key: 'pending', label: 'অর্ডার গৃহীত' },
  { key: 'confirmed', label: 'নিশ্চিত' },
  { key: 'processing', label: 'প্রক্রিয়াধীন' },
  { key: 'packed', label: 'প্যাকড' },
  { key: 'shipped', label: 'শিপড' },
  { key: 'delivered', label: 'ডেলিভার্ড' }
];

const PROGRESS_STEPS_EN = [
  { key: 'pending', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Processing' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' }
];

export default function TrackOrder() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderId') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const fetchTracking = async (ordNo, ph) => {
    if (!ordNo.trim() || !ph.trim()) {
      setErrorMessage(t('trackOrder.enterDetails', 'অর্ডার নম্বর ও মোবাইল নম্বর দিন।'));
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setOrderData(null);

    try {
      const res = await api.post('/orders/track', {
        orderNumber: ordNo.trim(),
        phone: ph.trim()
      });

      if (res.data?.success) {
        setOrderData(res.data.data);
      } else {
        setErrorMessage(res.data?.message || t('trackOrder.orderNotFound', 'অর্ডারের তথ্য পাওয়া যায়নি।'));
      }
    } catch (err) {
      const msg = err.response?.data?.message || t('trackOrder.trackError', 'সঠিক তথ্য দিন অথবা কিছুক্ষণ পর চেষ্টা করুন।');
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qOrderId = searchParams.get('orderId');
    const qPhone = searchParams.get('phone');
    if (qOrderId && qPhone) {
      fetchTracking(qOrderId, qPhone);
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchTracking(orderNumber, phone);
  };

  const progressSteps = i18n.language === 'en' ? PROGRESS_STEPS_EN : PROGRESS_STEPS_BN;
  const statusDict = i18n.language === 'en' ? STATUS_LABELS_EN : STATUS_LABELS_BN;

  const currentStatusIndex = progressSteps.findIndex(
    (step) => step.key === orderData?.orderStatus
  );

  return (
    <div className="pt-2 pb-4">
      <Container>
        {/* Tracking Search Card */}
        <div className="card shadow-sm border-0 rounded-3 p-4 mb-4" style={{ maxWidth: '720px' }}>
          <form onSubmit={handleSubmit}>
            <div className="row g-3 align-items-end">
              <div className="col-md-5">
                <label className="form-label small fw-semibold">
                  {t('trackOrder.orderNumber', 'অর্ডার নম্বর')} <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder={i18n.language === 'en' ? 'e.g. BB-261125-0001' : 'যেমন: BB-261125-0001'}
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  required
                />
              </div>
              <div className="col-md-5">
                <label className="form-label small fw-semibold">
                  {t('trackOrder.phoneNumber', 'মোবাইল নম্বর')} <span className="text-danger">*</span>
                </label>
                <input
                  type="tel"
                  className="form-control"
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="col-md-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="w-100 d-flex align-items-center justify-content-center gap-1 py-2"
                  disabled={loading}
                >
                  <Search size={16} /> {t('trackOrder.trackButton', 'ট্র্যাক')}
                </Button>
              </div>
            </div>
          </form>
        </div>

        {loading && (
          <div className="py-4 text-center">
            <Loading text={t('trackOrder.searchingText', 'অর্ডারের তথ্য খোঁজা হচ্ছে...')} />
          </div>
        )}

        {errorMessage && (
          <div className="alert alert-danger py-3 mb-4 d-flex align-items-center gap-2" style={{ maxWidth: '720px' }}>
            <AlertCircle size={20} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Tracking Result View */}
        {orderData && (
          <div className="card shadow-sm border-0 rounded-3 p-4 mb-4" style={{ maxWidth: '850px' }}>
            <div className="d-flex flex-wrap justify-content-between align-items-center border-bottom pb-3 mb-4">
              <div>
                <h5 className="fw-bold mb-1">
                  {i18n.language === 'en' ? 'Order No: ' : 'অর্ডার নং: '}
                  {orderData.orderNumber}
                </h5>
                <span className="text-muted small">
                  {i18n.language === 'en' ? 'Order Date: ' : 'অর্ডারের তারিখ: '}
                  {new Date(orderData.createdAt).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'bn-BD')}
                </span>
              </div>
              <div>
                <span
                  className={`badge fs-6 px-3 py-2 ${
                    orderData.orderStatus === 'delivered'
                      ? 'bg-success'
                      : orderData.orderStatus === 'cancelled'
                      ? 'bg-danger'
                      : 'bg-primary'
                  }`}
                >
                  {statusDict[orderData.orderStatus] || orderData.orderStatus}
                </span>
              </div>
            </div>

            {/* Progress Bar / Stepper (if not cancelled/returned) */}
            {orderData.orderStatus !== 'cancelled' && orderData.orderStatus !== 'returned' && (
              <div className="py-3 px-2 mb-4 bg-light rounded-3">
                <div className="d-flex justify-content-between position-relative">
                  {progressSteps.map((step, idx) => {
                    const isCompleted = idx <= currentStatusIndex;
                    const isCurrent = idx === currentStatusIndex;
                    return (
                      <div key={step.key} className="text-center flex-fill position-relative" style={{ zIndex: 1 }}>
                        <div
                          className={`rounded-circle mx-auto d-flex align-items-center justify-content-center ${
                            isCompleted ? 'bg-primary text-white' : 'bg-white border text-muted'
                          } ${isCurrent ? 'ring' : ''}`}
                          style={{ width: '36px', height: '36px', fontWeight: 'bold' }}
                        >
                          {isCompleted ? <CheckCircle2 size={18} /> : formatNumber(idx + 1, i18n.language)}
                        </div>
                        <div className={`small mt-2 ${isCurrent ? 'fw-bold text-primary' : 'text-muted'}`}>
                          {step.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {orderData.orderStatus === 'cancelled' && (
              <div className="alert alert-danger py-2 mb-4 d-flex align-items-center gap-2">
                <AlertTriangle size={18} /> {i18n.language === 'en' ? 'This order has been cancelled.' : 'এই অর্ডারটি বাতিল করা হয়েছে।'}
              </div>
            )}

            {/* Customer & Payment Snapshot */}
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <span className="text-muted small d-block">{i18n.language === 'en' ? 'Customer Name:' : 'গ্রাহকের নাম:'}</span>
                <strong>{orderData.customerName}</strong>
              </div>
              <div className="col-md-4">
                <span className="text-muted small d-block">{i18n.language === 'en' ? 'Mobile (Masked):' : 'মোবাইল নম্বর (মাস্কড):'}</span>
                <strong>{orderData.customerPhoneMasked}</strong>
              </div>
              <div className="col-md-4">
                <span className="text-muted small d-block">{i18n.language === 'en' ? 'Payment Method & Status:' : 'পেমেন্ট মেথড ও অবস্থা:'}</span>
                <strong>
                  {i18n.language === 'en'
                    ? `Cash on Delivery (${orderData.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'})`
                    : `ক্যাশ অন ডেলিভারি (${orderData.paymentStatus === 'paid' ? 'পরিশোধিত' : 'অপরিশোধিত'})`}
                </strong>
              </div>
            </div>

            {/* Ordered Items */}
            <h6 className="fw-bold border-bottom pb-2 mb-3">{i18n.language === 'en' ? 'Ordered Items' : 'পোশাকের তালিকা'}</h6>
            <div className="table-responsive mb-3">
              <table className="table align-middle">
                <thead className="table-light small">
                  <tr>
                    <th>{i18n.language === 'en' ? 'Product' : 'পোশাক'}</th>
                    <th className="text-center">{i18n.language === 'en' ? 'Quantity' : 'পরিমাণ'}</th>
                    <th className="text-end">{i18n.language === 'en' ? 'Total' : 'মোট মূল্য'}</th>
                  </tr>
                </thead>
                <tbody>
                  {orderData.items.map((item, idx) => {
                    const imgUrl = getImageUrl(item.image);
                    const displayTitle = getLocalized(item, 'title', i18n.language) || item.title;
                    return (
                      <tr key={idx}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <img
                              src={imgUrl}
                              alt={displayTitle}
                              className="rounded"
                              style={{ width: '44px', height: '44px', objectFit: 'cover' }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/images/product-placeholder.svg';
                              }}
                            />
                            <div>
                              <div className="fw-semibold small">{displayTitle}</div>
                              <div className="text-muted small">
                                {item.size && <span className="me-2">{i18n.language === 'en' ? 'Size' : 'সাইজ'}: {item.size}</span>}
                                {item.color && <span>{i18n.language === 'en' ? 'Color' : 'রং'}: {item.color}</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="text-center small">{formatNumber(item.quantity, i18n.language)}</td>
                        <td className="text-end fw-semibold small">
                          <Price price={item.totalPrice} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="border-top pt-3 d-flex flex-column align-items-end">
              <div className="d-flex justify-content-between gap-4 mb-1" style={{ minWidth: '220px' }}>
                <span className="text-muted small">{i18n.language === 'en' ? 'Subtotal:' : 'উপমোট:'}</span>
                <Price price={orderData.subtotal} />
              </div>
              <div className="d-flex justify-content-between gap-4 mb-2" style={{ minWidth: '220px' }}>
                <span className="text-muted small">{i18n.language === 'en' ? 'Delivery Charge:' : 'ডেলিভারি চার্জ:'}</span>
                <Price price={orderData.deliveryCharge} />
              </div>
              <div className="d-flex justify-content-between gap-4 fw-bold fs-5 border-top pt-2" style={{ minWidth: '220px' }}>
                <span>{i18n.language === 'en' ? 'Total:' : 'সর্বমোট:'}</span>
                <span className="text-primary"><Price price={orderData.totalAmount} /></span>
              </div>
            </div>
          </div>
        )}
        {/* Official Customer Support Assistance Card */}
        <div
          className="rounded-3 p-3 mt-4 text-center"
          style={{
            maxWidth: '720px',
            backgroundColor: '#202020',
            border: '1px solid #454545',
            color: '#F5F5F5'
          }}
        >
          <div className="small mb-2" style={{ color: '#D4D4D4' }}>
            {i18n.language === 'en'
              ? 'For any queries regarding your order or delivery, reach out to us directly:'
              : 'অর্ডার বা ডেলিভারি সংক্রান্ত যেকোনো সহায়তায় সরাসরি যোগাযোগ করুন:'}
          </div>
          <div className="d-flex flex-wrap justify-content-center align-items-center gap-3">
            <a
              href={CONTACT_CONFIG.phone.link}
              className="d-inline-flex align-items-center gap-2 text-decoration-none"
              style={{ color: '#D9C29A', fontWeight: 600 }}
              title="Call Directly"
            >
              <Phone size={15} /> {CONTACT_CONFIG.phone.display}
            </a>
            <span className="text-secondary d-none d-sm-inline">•</span>
            <a
              href={CONTACT_CONFIG.whatsapp.link}
              target="_blank"
              rel="noopener noreferrer"
              className="d-inline-flex align-items-center gap-2 text-decoration-none"
              style={{ color: '#86EFAC', fontWeight: 600 }}
              title="WhatsApp Message"
            >
              <MessageCircle size={15} /> WhatsApp: {CONTACT_CONFIG.whatsapp.display}
            </a>
            <span className="text-secondary d-none d-sm-inline">•</span>
            <a
              href={CONTACT_CONFIG.email.link}
              className="d-inline-flex align-items-center gap-2 text-decoration-none"
              style={{ color: '#D4D4D4', fontWeight: 500 }}
              title="Send Email"
            >
              <Mail size={15} /> {CONTACT_CONFIG.email.display}
            </a>
          </div>
        </div>
      </Container>
    </div>
  );
}
