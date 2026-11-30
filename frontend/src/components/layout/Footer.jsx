import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import BrandLogo from '../common/BrandLogo';
import SocialIcons from '../common/SocialIcons';
import CONTACT_CONFIG from '../../config/contactConfig';
import { formatNumber } from '../../utils/formatters';

export default function Footer() {
  const { t, i18n } = useTranslation();
  const currentYear = formatNumber(new Date().getFullYear(), i18n.language);

  return (
    <footer className="bb-footer" role="contentinfo">
      <div className="bb-footer-grid">
        {/* Section 1: Brand & Tagline */}
        <div className="bb-footer-brand-section">
          <div className="mb-3">
            <BrandLogo size="md" showTagline={false} />
          </div>
          <p
            className="text-muted mb-0"
            style={{ fontSize: '0.95rem', lineHeight: '1.7', maxWidth: '340px' }}
          >
            {t('footer.aboutStore', 'ঐতিহ্যবাহী বুনন শৈলী ও আধুনিক রুচির সমন্বয়ে প্রিমিয়াম পোশাকের একমাত্র নির্ভরযোগ্য প্রতিষ্ঠান।')}
          </p>
        </div>

        {/* Section 2: Quick Links */}
        <div>
          <h4 className="bb-footer-title">{t('footer.quickLinks', 'পোশাক ও কালেকশন')}</h4>
          <ul className="bb-footer-links">
            <li>
              <Link to="/shop">{t('nav.shop', 'সকল পণ্য')}</Link>
            </li>
            <li>
              <Link to="/new-arrivals">{t('nav.newArrivals', 'নতুন কালেকশন')}</Link>
            </li>
            <li>
              <Link to="/offers">{t('nav.specialOffers', 'বিশেষ অফার')}</Link>
            </li>
            <li>
              <Link to="/about">{t('nav.about', 'আমাদের সম্পর্কে')}</Link>
            </li>
          </ul>
        </div>

        {/* Section 3: Customer Care & Policies */}
        <div>
          <h4 className="bb-footer-title">{t('footer.customerCare', 'সহায়তা ও নীতি')}</h4>
          <ul className="bb-footer-links">
            <li>
              <Link to="/track-order">{t('nav.trackOrder', 'অর্ডার ট্র্যাকিং')}</Link>
            </li>
            <li>
              <Link to="/faq">{t('footer.faq', 'সাধারণ জিজ্ঞাসা')}</Link>
            </li>
            <li>
              <Link to="/return-policy">{t('footer.returnPolicy', 'ফেরত ও পরিবর্তন নীতি')}</Link>
            </li>
            <li>
              <Link to="/privacy-policy">{t('footer.privacyPolicy', 'গোপনীয়তা নীতি')}</Link>
            </li>
            <li>
              <Link to="/terms">{t('footer.terms', 'শর্তাবলি')}</Link>
            </li>
          </ul>
        </div>

        {/* Section 4: Contact Information */}
        <div>
          <h4 className="bb-footer-title">{t('footer.contact', 'যোগাযোগ')}</h4>
          <ul className="bb-footer-links">
            <li className="mb-2">
              <a
                href={CONTACT_CONFIG.phone.link}
                className="d-inline-flex align-items-center gap-2 text-decoration-none"
                style={{ color: '#D4D4D4', transition: 'color 180ms ease' }}
                title={t('common.dialDirect', 'সরাসরি কল করুন')}
              >
                <Phone size={15} style={{ color: '#D9C29A' }} />
                <span>{CONTACT_CONFIG.phone.display}</span>
              </a>
            </li>
            <li className="mb-2">
              <a
                href={CONTACT_CONFIG.whatsapp.link}
                target="_blank"
                rel="noopener noreferrer"
                className="d-inline-flex align-items-center gap-2 text-decoration-none"
                style={{ color: '#D4D4D4', transition: 'color 180ms ease' }}
                title={t('common.sendWhatsApp', 'হোয়াটসঅ্যাপে মেসেজ পাঠান')}
              >
                <MessageCircle size={15} style={{ color: '#86EFAC' }} />
                <span>{CONTACT_CONFIG.whatsapp.display}</span>
              </a>
            </li>
            <li className="mb-2">
              <a
                href={CONTACT_CONFIG.email.link}
                className="d-inline-flex align-items-center gap-2 text-decoration-none"
                style={{ color: '#D4D4D4', transition: 'color 180ms ease', wordBreak: 'break-all' }}
                title={t('common.sendEmail', 'ইমেইল পাঠান')}
              >
                <Mail size={15} style={{ color: '#D9C29A' }} />
                <span>{CONTACT_CONFIG.email.display}</span>
              </a>
            </li>
            <li className="mt-2">
              <Link to="/contact" style={{ color: '#D9C29A', fontWeight: 500 }}>
                {t('nav.contact', 'গ্রাহক সেবা ও মতামত')} →
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Horizontal Social Media Section in Bottom Footer */}
      <div className="bb-footer-social-section text-center my-4 pt-4 border-top border-secondary border-opacity-25">
        <SocialIcons
          showHeading={true}
          headingText={i18n.language === 'en' ? 'Connect With Us' : 'আমাদের সাথে যুক্ত থাকুন'}
          className="d-flex flex-column align-items-center"
        />
      </div>

      {/* Copyright */}
      <div className="bb-footer-bottom">
        <p className="mb-0">
          © {currentYear} {t('brand.name', 'বস্ত্রবিলাস')}। {t('footer.allRightsReserved', 'সর্বস্বত্ব সংরক্ষিত।')}
        </p>
      </div>
    </footer>
  );
}
