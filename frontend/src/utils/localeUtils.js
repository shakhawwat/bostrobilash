import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';

/**
 * Returns the localized value of a dynamic entity field.
 * Handles backward-compatible fields:
 * If lang === 'en', looks for: fieldEn, field_en, or falls back to Bengali field.
 * If lang === 'bn', looks for: field, fieldBn, or fieldEn.
 * 
 * @param {Object} entity - The product, category, banner, or variant object
 * @param {string} field - The base field name (e.g., 'name', 'description', 'size', 'color', 'fabricType')
 * @param {string} lang - 'bn' or 'en'
 * @returns {string} The localized string
 */
export function getLocalized(entity, field, lang = 'bn') {
  if (!entity || typeof entity !== 'object') return '';

  const cap = field.charAt(0).toUpperCase() + field.slice(1);
  const fieldEn = `${field}En`;
  const fieldSnakeEn = `${field}_en`;

  if (lang === 'en') {
    if (entity[fieldEn] && typeof entity[fieldEn] === 'string' && entity[fieldEn].trim()) {
      return entity[fieldEn];
    }
    if (entity[fieldSnakeEn] && typeof entity[fieldSnakeEn] === 'string' && entity[fieldSnakeEn].trim()) {
      return entity[fieldSnakeEn];
    }
    // Fallback to base Bengali field if English is unavailable
    return entity[field] || '';
  }

  // Default: Bengali
  return entity[field] || entity[fieldEn] || '';
}

/**
 * Custom hook to dynamically translate document.title
 */
export function useDocumentTitle(titleKey, fallbackTitle = 'বস্ত্রবিলাস') {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const translated = titleKey ? t(titleKey, fallbackTitle) : fallbackTitle;
    document.title = translated ? `${translated} | ${t('brand.name', 'বস্ত্রবিলাস')}` : t('brand.name', 'বস্ত্রবিলাস');
  }, [titleKey, fallbackTitle, i18n.language, t]);
}
