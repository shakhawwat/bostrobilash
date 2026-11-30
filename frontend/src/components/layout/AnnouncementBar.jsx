import React from 'react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../common/LanguageSwitcher';

export default function AnnouncementBar() {
  const { t } = useTranslation();

  return (
    <div
      className="bb-announcement-bar position-relative d-flex align-items-center justify-content-center px-2 px-sm-3"
      role="region"
      aria-label="Announcement"
    >
      <div className="text-center text-truncate px-1" style={{ maxWidth: 'calc(100% - 130px)' }}>
        <span style={{ letterSpacing: '0.015em' }}>
          {t('announcement.text', 'আপনার পছন্দের পোশাক, আপনার নিজস্ব স্টাইল।')}
        </span>
      </div>
      <div
        className="position-absolute end-0 me-2 me-sm-3 d-flex align-items-center"
        style={{ top: '50%', transform: 'translateY(-50%)' }}
      >
        <LanguageSwitcher />
      </div>
    </div>
  );
}
