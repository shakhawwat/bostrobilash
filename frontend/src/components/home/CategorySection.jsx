import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import { getImageUrl } from '../../utils/imageUtils';
import { getLocalized } from '../../utils/localeUtils';

const CATEGORY_REAL_IMAGES = {
  saree: '/product/saree.png',
  'three-piece': '/product/3pcs.png',
  'two-piece': '/product/2pcs.png',
  abaya: '/product/borka.png'
};

export default function CategorySection({ categories = [] }) {
  const { t, i18n } = useTranslation();
  if (!categories || categories.length === 0) return null;

  return (
    <section className="py-5" aria-label={t('sections.categoriesTitle', 'ক্যাটাগরি সমূহ')}>
      <Container>
        <SectionHeading
          title={t('sections.categoriesTitle', 'ক্যাটাগরি সমূহ')}
          subtitle={t('sections.categoriesSubtitle', 'আপনার পছন্দের ক্যাটাগরি বেছে নিন')}
          align="center"
        />

        <div className="row g-3 g-md-4 justify-content-center">
          {categories.map((cat) => {
            const rawImage =
              cat.image && cat.image !== '/images/category-placeholder.svg'
                ? cat.image
                : CATEGORY_REAL_IMAGES[cat.slug] || cat.image || '/images/category-placeholder.svg';

            const catName = getLocalized(cat, 'name', i18n.language);

            return (
              <div
                key={cat.id || cat.slug}
                className="col-4 col-sm-3 col-md-3 col-lg-auto"
                style={{ minWidth: '110px' }}
              >
                <Link to={`/category/${cat.slug}`} className="bb-category-card">
                  <div className="bb-category-img-box category-image">
                    <img
                      src={getImageUrl(rawImage)}
                      alt={catName}
                      loading="lazy"
                      width="88"
                      height="88"
                      className="category-image-img"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/category-placeholder.svg';
                      }}
                    />
                  </div>
                  <span className="bb-category-name">{catName}</span>
                </Link>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
