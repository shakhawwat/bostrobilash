/**
 * Development preview data for Homepage.
 * NOTE: These are preview placeholders and are NOT inserted into MongoDB.
 * In Step 05, these sections will dynamically fetch from the backend API.
 */

export const previewBanners = [
  {
    id: 'banner-1',
    badge: 'নতুন কালেকশন',
    title: 'ঐতিহ্যের ছোঁয়ায় আপনার সৌন্দর্য',
    description: 'আপনার পছন্দের পোশাক, আপনার নিজস্ব স্টাইল।',
    primaryCtaText: 'কালেকশন দেখুন',
    primaryCtaLink: '/shop',
    secondaryCtaText: 'সকল পণ্য',
    secondaryCtaLink: '/shop',
    image: '/images/hero-banner.svg'
  }
];

export const previewCategories = [
  { id: 'cat-1', name: 'শাড়ি', slug: 'saree', image: '/product/saree.png' },
  { id: 'cat-2', name: 'থ্রি-পিস', slug: 'three-piece', image: '/product/3pcs.png' },
  { id: 'cat-3', name: 'টু-পিস', slug: 'two-piece', image: '/product/2pcs.png' },
  { id: 'cat-4', name: 'কুর্তি', slug: 'kurti', image: '/images/category-placeholder.svg' },
  { id: 'cat-5', name: 'আবায়া', slug: 'abaya', image: '/product/borka.png' },
  { id: 'cat-6', name: 'ফেব্রিক', slug: 'fabric', image: '/images/category-placeholder.svg' },
  { id: 'cat-7', name: 'ওড়না', slug: 'orna', image: '/images/category-placeholder.svg' },
  { id: 'cat-8', name: 'হাতের কাজের পোশাক', slug: 'handcraft', image: '/images/category-placeholder.svg' }
];

export const previewProducts = [
  {
    id: 'prod-1',
    name: 'জামদানি শাড়ি',
    slug: 'premium-jamdani-saree',
    categoryName: 'শাড়ি',
    regularPrice: 450000, // 4,500 BDT in poisha
    salePrice: 395000,    // 3,950 BDT in poisha
    image: '/images/product-placeholder.svg',
    stock: 15,
    isNew: true,
    isFeatured: true
  },
  {
    id: 'prod-2',
    name: 'আড়ং কটন থ্রি-পিস',
    slug: 'cotton-three-piece',
    categoryName: 'থ্রি-পিস',
    regularPrice: 280000, // 2,800 BDT in poisha
    salePrice: null,
    image: '/images/product-placeholder.svg',
    stock: 20,
    isNew: true,
    isFeatured: true
  },
  {
    id: 'prod-3',
    name: 'সিল্ক এমব্রয়ডারি কুর্তি',
    slug: 'silk-embroidery-kurti',
    categoryName: 'কুর্তি',
    regularPrice: 185000, // 1,850 BDT in poisha
    salePrice: 160000,    // 1,600 BDT in poisha
    image: '/images/product-placeholder.svg',
    stock: 12,
    isNew: true,
    isFeatured: false
  },
  {
    id: 'prod-4',
    name: 'প্রিমিয়াম দুবাই আবায়া',
    slug: 'premium-dubai-abaya',
    categoryName: 'আবায়া',
    regularPrice: 380000, // 3,800 BDT in poisha
    salePrice: null,
    image: '/images/product-placeholder.svg',
    stock: 8,
    isNew: true,
    isFeatured: true
  },
  {
    id: 'prod-5',
    name: 'ঐতিহ্যবাহী খাদি টু-পিস',
    slug: 'traditional-khadi-two-piece',
    categoryName: 'টু-পিস',
    regularPrice: 220000, // 2,200 BDT in poisha
    salePrice: 195000,    // 1,950 BDT in poisha
    image: '/images/product-placeholder.svg',
    stock: 10,
    isNew: false,
    isFeatured: true
  },
  {
    id: 'prod-6',
    name: 'হ্যান্ডলুম তসর শাড়ি',
    slug: 'handloom-tussar-saree',
    categoryName: 'শাড়ি',
    regularPrice: 520000, // 5,200 BDT in poisha
    salePrice: 480000,    // 4,800 BDT in poisha
    image: '/images/product-placeholder.svg',
    stock: 6,
    isNew: false,
    isFeatured: true
  },
  {
    id: 'prod-7',
    name: 'পিওর লিনেন আনস্টিচড ফেব্রিক',
    slug: 'pure-linen-unstitched-fabric',
    categoryName: 'ফেব্রিক',
    regularPrice: 140000, // 1,400 BDT in poisha
    salePrice: null,
    image: '/images/product-placeholder.svg',
    stock: 25,
    isNew: false,
    isFeatured: false
  },
  {
    id: 'prod-8',
    name: 'শিপন সিকোয়েন্স ওড়না',
    slug: 'chiffon-sequence-orna',
    categoryName: 'ওড়না',
    regularPrice: 85000, // 850 BDT in poisha
    salePrice: 75000,    // 750 BDT in poisha
    image: '/images/product-placeholder.svg',
    stock: 30,
    isNew: false,
    isFeatured: false
  }
];

export const shoppingInfoItems = [
  {
    id: 'info-1',
    title: 'সহজ অর্ডার প্রক্রিয়া',
    description: 'সহজ ইন্টারফেসে খুব দ্রুত আপনার পছন্দের পোশাক অর্ডার করুন।',
    iconName: 'PackageCheck',
    link: '/shop'
  },
  {
    id: 'info-2',
    title: 'ডেলিভারি সংক্রান্ত তথ্য',
    description: 'সারাদেশে নির্ধারিত কুরিয়ার নেটওয়ার্কে দ্রুত ডেলিভারি সুবিধা।',
    iconName: 'Truck',
    link: '/track-order'
  },
  {
    id: 'info-3',
    title: 'পেমেন্ট পদ্ধতি',
    description: 'ক্যাশ অন ডেলিভারি এবং সহজ ডিজিটাল পেমেন্টের ব্যবস্থা।',
    iconName: 'CreditCard',
    link: '/faq'
  },
  {
    id: 'info-4',
    title: 'গ্রাহক সহায়তা',
    description: 'যেকোনো জিজ্ঞাসা ও প্রয়োজনে আমাদের কাস্টমার কেয়ার পাশে রয়েছে।',
    iconName: 'Headphones',
    link: '/contact'
  }
];
