import React from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../components/common/Container';

export default function About() {
  const { i18n } = useTranslation();
  const isEn = i18n.language === 'en';

  return (
    <div className="pt-2 pb-4">
      <Container>
        <div
          className="p-4 p-md-5 rounded-4 bg-white"
          style={{ border: '1px solid var(--color-border)', lineHeight: '1.9' }}
        >
          <p className="fs-5 fw-medium" style={{ color: 'var(--color-primary)' }}>
            {isEn
              ? 'Bostrobilash: The harmony of traditional weave and modern sophistication.'
              : 'ঐতিহ্যবাহী বুনন ও আধুনিক রুচির মেলবন্ধনে বস্ত্রবিলাস।'}
          </p>
          <p>
            {isEn
              ? 'We believe that clothing is not just fabric to wear, but an authentic expression of your identity and heritage. Our mission is to deliver premium quality garments blending the rich heritage of Bangladesh weaving artistry with contemporary design.'
              : 'আমরা বিশ্বাস করি, প্রতিটি পোশাক কেবল পরিধেয় নয়, বরং তা আপনার ব্যক্তিত্ব এবং সংস্কৃতির বহিঃপ্রকাশ। বাংলাদেশের সমৃদ্ধ তাঁত শিল্প ও আধুনিক ট্রেন্ডের সমন্বয়ে প্রিমিয়াম মানের পোশাক পৌঁছে দেওয়াই আমাদের মূল লক্ষ্য।'}
          </p>
          <p className="mb-0 text-muted">
            {isEn
              ? 'We are committed to delivering unmatched elegance through finest fabrics, exquisite stitching, and fair pricing.'
              : 'উন্নত ফ্যাব্রিক, নিখুঁত সেলাই এবং সাশ্রয়ী মূল্যে আভিজাত্য নিশ্চিত করতে আমরা নিরলসভাবে কাজ করে যাচ্ছি।'}
          </p>
        </div>
      </Container>
    </div>
  );
}
