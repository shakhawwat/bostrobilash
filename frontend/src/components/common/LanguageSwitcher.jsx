import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export default function LanguageSwitcher({ className = '' }) {
  const { i18n } = useTranslation();
  const currentLang = i18n.language === 'en' ? 'en' : 'bn';

  const switchLanguage = (lang) => {
    if (lang !== currentLang) {
      i18n.changeLanguage(lang);
    }
  };

  return (
    <div
      className={`bb-lang-switcher d-inline-flex align-items-center ${className}`}
      role="group"
      aria-label="Language selection"
    >
      <Globe size={13} style={{ color: '#D9C29A', marginRight: '5px', flexShrink: 0 }} aria-hidden="true" />
      <div
        className="d-inline-flex rounded overflow-hidden"
        style={{ border: '1px solid rgba(217, 194, 154, 0.45)', background: 'rgba(0, 0, 0, 0.3)' }}
      >
        <button
          type="button"
          onClick={() => switchLanguage('bn')}
          className="bb-lang-btn border-0 py-0 px-2 fw-semibold"
          style={{
            fontSize: '11px',
            lineHeight: '18px',
            backgroundColor: currentLang === 'bn' ? '#D9C29A' : 'transparent',
            color: currentLang === 'bn' ? '#121212' : '#D9C29A',
            transition: 'all 150ms ease',
            cursor: 'pointer'
          }}
          aria-pressed={currentLang === 'bn'}
          title="বাংলায় পরিবর্তন করুন"
        >
          বাংলা
        </button>
        <button
          type="button"
          onClick={() => switchLanguage('en')}
          className="bb-lang-btn border-0 py-0 px-2 fw-semibold"
          style={{
            fontSize: '11px',
            lineHeight: '18px',
            backgroundColor: currentLang === 'en' ? '#D9C29A' : 'transparent',
            color: currentLang === 'en' ? '#121212' : '#D9C29A',
            transition: 'all 150ms ease',
            cursor: 'pointer'
          }}
          aria-pressed={currentLang === 'en'}
          title="Switch to English"
        >
          EN
        </button>
      </div>
    </div>
  );
}
