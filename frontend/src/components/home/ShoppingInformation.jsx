import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../common/Container';
import { PackageCheck, Truck, CreditCard, Headphones } from 'lucide-react';

const iconMap = {
  PackageCheck: PackageCheck,
  Truck: Truck,
  CreditCard: CreditCard,
  Headphones: Headphones
};

export default function ShoppingInformation({ items = [] }) {
  if (!items || items.length === 0) return null;

  return (
    <section className="py-4 py-md-5 border-bottom" aria-label="সেবা ও তথ্য">
      <Container>
        <div className="row g-3 g-md-4">
          {items.map((item) => {
            const IconComponent = iconMap[item.iconName] || PackageCheck;
            return (
              <div key={item.id} className="col-12 col-sm-6 col-lg-3">
                <Link to={item.link || '/shop'} className="bb-info-card">
                  <div className="bb-info-icon-box">
                    <IconComponent size={24} strokeWidth={1.8} />
                  </div>
                  <div>
                    <h3 className="bb-info-card-title">{item.title}</h3>
                    <p className="bb-info-card-desc">{item.description}</p>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
