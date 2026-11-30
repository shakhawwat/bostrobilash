require('dotenv').config();
const mongoose = require('mongoose');
const { Category, Product, ProductVariant, Banner, Settings } = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');

async function seedCatalog() {
  console.log('--- Bostrobilash Catalog Seeding ---');

  // Safety checks: Development only & explicit confirmation
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Seeding is strictly forbidden in production.');
    process.exit(1);
  }

  const hasConfirmFlag = process.argv.includes('--confirm');
  if (!hasConfirmFlag) {
    console.error('ERROR: Seeding requires explicit confirmation flag: --confirm');
    console.error('Run: node backend/scripts/seed-catalog.js --confirm');
    process.exit(1);
  }

  const dbName = process.env.MONGODB_DB_NAME || 'bostrobilash';
  if (dbName !== 'bostrobilash') {
    console.error(`ERROR: Seeding is restricted to the local "bostrobilash" database. Target is "${dbName}".`);
    process.exit(1);
  }

  await connectDB();
  console.log('Connected to database:', mongoose.connection.name);

  // 1. Seed Banners (idempotent)
  const existingBanners = await Banner.countDocuments();
  if (existingBanners === 0) {
    await Banner.create({
      title: 'ঐতিহ্যের ছোঁয়ায় আপনার সৌন্দর্য',
      subtitle: 'বস্ত্রবিলাসের প্রিমিয়াম কালেকশন',
      image: '/images/hero-banner.svg',
      buttonText: 'কালেকশন দেখুন',
      targetUrl: '/shop',
      sortOrder: 1,
      isActive: true
    });
    console.log('✓ Seeded hero banner');
  } else {
    console.log(`✓ Banners already present (${existingBanners})`);
  }

  // 2. Seed Categories (idempotent)
  const sampleCategories = [
    { name: 'শাড়ি', slug: 'saree', image: '/product/saree.png', sortOrder: 1 },
    { name: 'থ্রি-পিস', slug: 'three-piece', image: '/product/3pcs.png', sortOrder: 2 },
    { name: 'টু-পিস', slug: 'two-piece', image: '/product/2pcs.png', sortOrder: 3 },
    { name: 'কুর্তি', slug: 'kurti', image: '/images/category-placeholder.svg', sortOrder: 4 },
    { name: 'আবায়া', slug: 'abaya', image: '/product/borka.png', sortOrder: 5 },
    { name: 'ফেব্রিক', slug: 'fabric', image: '/images/category-placeholder.svg', sortOrder: 6 },
    { name: 'ওড়না', slug: 'orna', image: '/images/category-placeholder.svg', sortOrder: 7 },
    { name: 'হাতের কাজের পোশাক', slug: 'handcraft', image: '/images/category-placeholder.svg', sortOrder: 8 }
  ];

  const categoryMap = {};
  for (const catData of sampleCategories) {
    let cat = await Category.findOne({ slug: catData.slug });
    if (!cat) {
      cat = await Category.create({ ...catData, isActive: true });
      console.log(`✓ Seeded category: ${cat.name}`);
    } else {
      console.log(`✓ Category exists: ${cat.name}`);
    }
    categoryMap[cat.slug] = cat._id;
  }

  // 3. Seed Products and Variants (idempotent)
  const sampleProducts = [
    {
      name: 'জামদানি শাড়ি',
      slug: 'premium-jamdani-saree',
      sku: 'SAR-JAM-001',
      categorySlug: 'saree',
      productType: 'ready-made',
      description: 'ঐতিহ্যবাহী ঢাকাই জামদানি শাড়ি। সুতি সুতার নিখুঁত বুননে তৈরি আভিজাত্যপূর্ণ পোশাক।',
      fabricType: 'কটন জামদানি',
      regularPrice: 450000, // 4,500 BDT in poisha
      salePrice: 395000,    // 3,950 BDT in poisha
      purchaseCost: 300000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'SAR-JAM-001-RED', size: '১২ হাত', color: 'লাল', colorCode: '#B91C1C', stock: 15, reservedStock: 0 },
        { sku: 'SAR-JAM-001-BLUE', size: '১২ হাত', color: 'নীল', colorCode: '#1D4ED8', stock: 10, reservedStock: 0 }
      ]
    },
    {
      name: 'আড়ং কটন থ্রি-পিস',
      slug: 'cotton-three-piece',
      sku: 'TP-COT-002',
      categorySlug: 'three-piece',
      productType: 'unstitched',
      description: 'প্রিমিয়াম কোয়ালিটি সুতি থ্রি-পিস। গরমে আরামদায়ক ও রুচিশীল নকশা।',
      fabricType: '১০০% পিওর কটন',
      regularPrice: 280000, // 2,800 BDT in poisha
      salePrice: null,
      purchaseCost: 190000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'TP-COT-002-FREE', size: 'ফ্রি সাইজ', color: 'পেস্ট', colorCode: '#99F6E4', stock: 20, reservedStock: 0 }
      ]
    },
    {
      name: 'সিল্ক এমব্রয়ডারি কুর্তি',
      slug: 'silk-embroidery-kurti',
      sku: 'KRT-SLK-003',
      categorySlug: 'kurti',
      productType: 'ready-made',
      description: 'জমকালো এমব্রয়ডারি কাজের আকর্ষণীয় সিল্ক কুর্তি। উৎসবের জন্য মানানসই।',
      fabricType: 'আর্ট সিল্ক',
      regularPrice: 185000, // 1,850 BDT in poisha
      salePrice: 160000,    // 1,600 BDT in poisha
      purchaseCost: 110000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: false,
      status: 'active',
      variants: [
        { sku: 'KRT-SLK-003-M', size: 'M (৩৮)', color: 'মেরুন', colorCode: '#650D23', stock: 8, reservedStock: 0 },
        { sku: 'KRT-SLK-003-L', size: 'L (৪০)', color: 'মেরুন', colorCode: '#650D23', stock: 12, reservedStock: 0 }
      ]
    },
    {
      name: 'প্রিমিয়াম দুবাই আবায়া',
      slug: 'premium-dubai-abaya',
      sku: 'ABY-DUB-004',
      categorySlug: 'abaya',
      productType: 'ready-made',
      description: 'দুবাই চেরি ফেব্রিকের মার্জিত কাটের প্রিমিয়াম আবায়া। নরম ও আরামদায়ক ফল।',
      fabricType: 'দুবাই চেরি জর্জেট',
      regularPrice: 380000, // 3,800 BDT in poisha
      salePrice: null,
      purchaseCost: 250000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'ABY-DUB-004-52', size: '৫২', color: 'কালো', colorCode: '#000000', stock: 5, reservedStock: 0 },
        { sku: 'ABY-DUB-004-54', size: '৫৪', color: 'কালো', colorCode: '#000000', stock: 7, reservedStock: 0 }
      ]
    },
    {
      name: 'ঐতিহ্যবাহী খাদি টু-পিস',
      slug: 'traditional-khadi-two-piece',
      sku: 'TWO-KHD-005',
      categorySlug: 'two-piece',
      productType: 'ready-made',
      description: 'হাতে বোনা কুমিল্লার আসল খাদি কাপড়ের আরামদায়ক টু-পিস।',
      fabricType: 'খাদি কটন',
      regularPrice: 220000, // 2,200 BDT in poisha
      salePrice: 195000,    // 1,950 BDT in poisha
      purchaseCost: 140000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'TWO-KHD-005-M', size: 'M', color: 'অফ-হোয়াইট', colorCode: '#FAF8F5', stock: 10, reservedStock: 0 }
      ]
    },
    {
      name: 'হ্যান্ডলুম তসর শাড়ি',
      slug: 'handloom-tussar-saree',
      sku: 'SAR-TSR-006',
      categorySlug: 'saree',
      productType: 'ready-made',
      description: 'হাতে বোনা খাঁটি তসর সিল্ক শাড়ি। রাজকীয় সৌন্দর্য ও কোমল অনুভূতি।',
      fabricType: 'তসর সিল্ক',
      regularPrice: 520000, // 5,200 BDT in poisha
      salePrice: 480000,    // 4,800 BDT in poisha
      purchaseCost: 380000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'SAR-TSR-006-GOLD', size: '১২ হাত', color: 'গোল্ডেন', colorCode: '#C49B55', stock: 6, reservedStock: 0 }
      ]
    },
    {
      name: 'পিওর লিনেন আনস্টিচড ফেব্রিক',
      slug: 'pure-linen-unstitched-fabric',
      sku: 'FAB-LIN-007',
      categorySlug: 'fabric',
      productType: 'unstitched',
      description: 'ইউরোপিয়ান গ্রেড পিওর লিনেন ফেব্রিক। শার্ট, পাঞ্জাবি বা কামিজ তৈরির জন্য প্রযোজ্য।',
      fabricType: 'পিওর লিনেন',
      regularPrice: 140000, // 1,400 BDT in poisha per yard
      salePrice: null,
      purchaseCost: 90000,
      sellingUnit: 'yard',
      images: ['/images/product-placeholder.svg'],
      featured: false,
      status: 'active',
      variants: [
        { sku: 'FAB-LIN-007-WHT', size: 'বহর ৫৮ ইঞ্চি', color: 'সাদা', colorCode: '#FFFFFF', stock: 25, reservedStock: 0 }
      ]
    },
    {
      name: 'শিপন সিকোয়েন্স ওড়না',
      slug: 'chiffon-sequence-orna',
      sku: 'ORN-CHF-008',
      categorySlug: 'orna',
      productType: 'ready-made',
      description: 'হালকা ও আকর্ষণীয় সিকোয়েন্স কাজের সফট শিপন ওড়না।',
      fabricType: 'শিপন',
      regularPrice: 85000, // 850 BDT in poisha
      salePrice: 75000,    // 750 BDT in poisha
      purchaseCost: 50000,
      sellingUnit: 'piece',
      images: ['/images/product-placeholder.svg'],
      featured: false,
      status: 'active',
      variants: [
        { sku: 'ORN-CHF-008-BLK', size: '৫ হাত', color: 'কালো', colorCode: '#000000', stock: 30, reservedStock: 0 }
      ]
    }
  ];

  for (const prodData of sampleProducts) {
    const { categorySlug, variants, ...prodFields } = prodData;
    const categoryId = categoryMap[categorySlug];
    if (!categoryId) continue;

    let product = await Product.findOne({ sku: prodFields.sku });
    if (!product) {
      product = await Product.create({
        ...prodFields,
        categoryId
      });
      console.log(`✓ Seeded product: ${product.name}`);

      for (const variantData of variants) {
        await ProductVariant.create({
          ...variantData,
          productId: product._id,
          isActive: true
        });
      }
      console.log(`  ✓ Added ${variants.length} variant(s) for ${product.name}`);
    } else {
      console.log(`✓ Product exists: ${product.name}`);
    }
  }

  console.log('--- Catalog Seeding Completed Successfully ---');
  await disconnectDB();
  process.exit(0);
}

seedCatalog().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
