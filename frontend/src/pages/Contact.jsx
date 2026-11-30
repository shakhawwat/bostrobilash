import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';
import { Phone, MessageCircle, Mail, Globe } from 'lucide-react';
import CONTACT_CONFIG from '../config/contactConfig';
import SocialIcons from '../components/common/SocialIcons';
import { trackContact } from '../services/trackingService';

export default function Contact() {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    trackContact();
  }, []);

  return (
    <div className="pt-2 pb-5 bb-contact-page">
      <Container style={{ maxWidth: '840px' }}>
        <div className="bb-contact-card p-4 p-md-5">
          <div className="text-center mb-4 pb-2 border-bottom border-secondary border-opacity-25">
            <h1 className="h3 fw-bold mb-2" style={{ color: '#D9C29A' }}>
              {t('contact.title', 'যোগাযোগ করুন')}
            </h1>
            <p className="text-muted small mb-0">
              {i18n.language === 'en'
                ? 'Bostrobilash customer care is always at your service. Contact us directly for any queries or assistance.'
                : 'বস্ত্রবিলাস কাস্টমার কেয়ার সর্বদা আপনার সেবায় নিয়োজিত। যেকোনো জিজ্ঞাসা বা সহায়তায় সরাসরি যোগাযোগ করুন।'}
            </p>
          </div>

          <div className="row g-3 g-md-4 mb-4">
            {/* Phone Number */}
            <div className="col-12 col-sm-6">
              <a
                href={CONTACT_CONFIG.phone.link}
                className="bb-contact-item"
                title={i18n.language === 'en' ? 'Call Directly' : 'সরাসরি কল করুন'}
              >
                <div className="bb-contact-item-icon">
                  <Phone size={22} />
                </div>
                <div>
                  <div className="bb-contact-item-label">{i18n.language === 'en' ? 'Phone Number' : CONTACT_CONFIG.phone.label}</div>
                  <div className="bb-contact-item-value">{CONTACT_CONFIG.phone.display}</div>
                </div>
              </a>
            </div>

            {/* WhatsApp */}
            <div className="col-12 col-sm-6">
              <a
                href={CONTACT_CONFIG.whatsapp.link}
                target="_blank"
                rel="noopener noreferrer"
                className="bb-contact-item"
                title={i18n.language === 'en' ? 'Send WhatsApp Message' : 'হোয়াটসঅ্যাপে মেসেজ পাঠান'}
              >
                <div className="bb-contact-item-icon" style={{ color: '#86EFAC', borderColor: 'rgba(134, 239, 172, 0.35)', backgroundColor: 'rgba(134, 239, 172, 0.12)' }}>
                  <MessageCircle size={22} />
                </div>
                <div>
                  <div className="bb-contact-item-label">{i18n.language === 'en' ? 'WhatsApp' : CONTACT_CONFIG.whatsapp.label}</div>
                  <div className="bb-contact-item-value">{CONTACT_CONFIG.whatsapp.display}</div>
                </div>
              </a>
            </div>

            {/* Email */}
            <div className="col-12 col-sm-6">
              <a
                href={CONTACT_CONFIG.email.link}
                className="bb-contact-item"
                title={i18n.language === 'en' ? 'Send Email' : 'ইমেইল পাঠান'}
              >
                <div className="bb-contact-item-icon">
                  <Mail size={22} />
                </div>
                <div>
                  <div className="bb-contact-item-label">{i18n.language === 'en' ? 'Official Email' : CONTACT_CONFIG.email.label}</div>
                  <div className="bb-contact-item-value" style={{ wordBreak: 'break-all' }}>
                    {CONTACT_CONFIG.email.display}
                  </div>
                </div>
              </a>
            </div>

            {/* Website */}
            <div className="col-12 col-sm-6">
              <a
                href={CONTACT_CONFIG.website.link}
                target="_blank"
                rel="noopener noreferrer"
                className="bb-contact-item"
                title={i18n.language === 'en' ? 'Official Website' : 'অফিসিয়াল ওয়েবসাইট'}
              >
                <div className="bb-contact-item-icon">
                  <Globe size={22} />
                </div>
                <div>
                  <div className="bb-contact-item-label">{i18n.language === 'en' ? 'Website' : CONTACT_CONFIG.website.label}</div>
                  <div className="bb-contact-item-value">{CONTACT_CONFIG.website.display}</div>
                </div>
              </a>
            </div>
          </div>

          {/* Social Media Section */}
          <div className="pt-3 border-top border-secondary border-opacity-25 text-center">
            <h5 className="bb-social-heading mb-3">
              {i18n.language === 'en' ? 'Social Media' : 'সামাজিক যোগাযোগ মাধ্যম'}
            </h5>
            <div className="d-flex justify-content-center">
              <SocialIcons />
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
