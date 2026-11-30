import i18n from '../i18n';

/**
 * Gets the effective language code ('bn' or 'en').
 * @param {string} [overrideLang]
 * @returns {string}
 */
export function getCurrentLang(overrideLang) {
  if (overrideLang === 'en' || overrideLang === 'bn') return overrideLang;
  try {
    const current = i18n.language || localStorage.getItem('bb_language');
    if (current === 'en') return 'en';
  } catch {}
  return 'bn';
}

/**
 * Formats integer poisha (1 BDT = 100 poisha) into BDT currency.
 * Bengali example: 295000 poisha -> ৳২,৯৫০
 * English example: 295000 poisha -> ৳2,950
 * 
 * @param {number} poisha 
 * @param {string} [lang] - Optional override 'bn' or 'en'
 * @returns {string} Formatted BDT string
 */
export function formatPrice(poisha, lang) {
  const activeLang = getCurrentLang(lang);
  if (poisha === null || poisha === undefined || isNaN(poisha)) {
    return activeLang === 'en' ? '৳0' : '৳০';
  }

  const bdt = poisha / 100;
  const isInteger = bdt % 1 === 0;
  const locale = activeLang === 'en' ? 'en-US' : 'bn-BD';

  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: isInteger ? 0 : 2,
    maximumFractionDigits: 2
  }).format(bdt);

  return `৳${formattedNumber}`;
}

/**
 * Formats numbers / quantities according to active locale.
 * @param {number|string} num
 * @param {string} [lang]
 * @returns {string}
 */
export function formatNumber(num, lang) {
  const activeLang = getCurrentLang(lang);
  if (num === null || num === undefined || isNaN(Number(num))) {
    return activeLang === 'en' ? '0' : '০';
  }

  const locale = activeLang === 'en' ? 'en-US' : 'bn-BD';
  return new Intl.NumberFormat(locale).format(Number(num));
}

/**
 * Formats a standard date according to active locale.
 * @param {Date|string} date 
 * @param {string} [lang]
 * @returns {string}
 */
export function formatDate(date, lang) {
  if (!date) return '';
  const activeLang = getCurrentLang(lang);
  const locale = activeLang === 'en' ? 'en-US' : 'bn-BD';

  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  } catch {
    return String(date);
  }
}
