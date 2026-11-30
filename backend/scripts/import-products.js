require('dotenv').config();
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const { Product, ProductVariant, Category, Banner } = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');

async function importProducts() {
  console.log('=== বস্ত্রবিলাস (Bostrobilash) — পণ্য ও বাস্তব ছবি সংযোজন ===\n');

  const dbName = process.env.MONGODB_DB_NAME || 'bostrobilash';
  if (dbName !== 'bostrobilash') {
    console.error(`ত্রুটি: শুধুমাত্র স্থানীয় "bostrobilash" ডেটাবেজে আমদানির অনুমতি রয়েছে। বর্তমান: "${dbName}"`);
    process.exit(1);
  }

  // 1. Inspect image directory
  const imageDir = path.resolve(__dirname, '../../frontend/public/product');
  if (!fs.existsSync(imageDir)) {
    console.error(`ত্রুটি: ছবি ডিরেক্টরি পাওয়া যায়নি: ${imageDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(imageDir).filter((f) => {
    return /\.(png|jpe?g|webp)$/i.test(f);
  });
  console.log(`✓ ডিরেক্টরিতে মোট ${files.length} টি পণ্যের ছবি শনাক্ত করা হয়েছে:`);
  files.forEach((f) => console.log(`   - ${f}`));

  await connectDB();
  console.log(`\n✓ সংযুক্ত ডেটাবেজ: ${mongoose.connection.name}`);

  // 2. Ensure Categories Exist & Update Category Thumbnails with Real Clothing Photos
  const categoryImageUpdates = {
    saree: '/product/saree.png',
    'three-piece': '/product/3pcs.png',
    'two-piece': '/product/2pcs.png',
    abaya: '/product/borka.png'
  };

  for (const [slug, imgPath] of Object.entries(categoryImageUpdates)) {
    await Category.updateOne(
      { slug },
      { $set: { image: imgPath } }
    );
    console.log(`✓ ক্যাটাগরি ছবি হালনাগাদ: ${slug} -> ${imgPath}`);
  }

  // Also update hero banner to use genuine clothing photography
  await Banner.updateMany(
    { isActive: true },
    { $set: { image: '/product/saree.png' } }
  );
  console.log('✓ ব্যানার ছবি বাস্তব পোশাকে হালনাগাদ: /product/saree.png');

  // Fetch category IDs
  const categories = await Category.find().lean();
  const categoryMap = {};
  categories.forEach((c) => {
    categoryMap[c.slug] = c._id;
  });

  // 3. Define Real Products mapped from verified image assets
  // Images:
  // - borka.png + borka2.png -> 1 product (gallery of 2 images)
  // - saree.png + saree3.png -> 1 product (gallery of 2 images)
  // - saree2.png -> 1 product
  // - 2pcs.png -> 1 product
  // - 2 pcs.png -> 1 product
  // - 3pcs.png -> 1 product
  // - 3pcs 2.png -> 1 product
  // - 3pcs3.png -> 1 product
  const productsToImport = [
    {
      name: 'লাল ঢাকাই জামদানি শাড়ি',
      slug: 'red-dhakai-jamdani-saree',
      sku: 'SAR-JAM-RD01',
      categorySlug: 'saree',
      productType: 'ready-made',
      description: 'ঐতিহ্যবাহী লাল ঢাকাই জামদানি শাড়ি। সুতি সুতার নিখুঁত কারুকাজ ও ঐতিহ্যবাহী বুননে তৈরি আভিজাত্যপূর্ণ পোশাক। উৎসব ও বিয়ের অনুষ্ঠানের জন্য মানানসই।',
      fabricType: 'সুতি জামদানি',
      regularPrice: 420000, // ৳৪,২০০
      salePrice: 385000,    // ৳৩,৮৫০
      sellingUnit: 'piece',
      images: ['/product/saree.png', '/product/saree3.png'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'SAR-JAM-RD01-12', size: '১২ হাত', color: 'গাঢ় লাল', colorCode: '#991B1B', stock: 12, reservedStock: 0 }
      ]
    },
    {
      name: 'সোনালী তসর সিল্ক শাড়ি',
      slug: 'golden-tussar-silk-saree',
      sku: 'SAR-TSR-GL02',
      categorySlug: 'saree',
      productType: 'ready-made',
      description: 'মার্জিত সোনালী রঙের খাঁটি তসর সিল্ক শাড়ি। উজ্জ্বল আভা ও কোমল বুননে আভিজাত্যের স্পর্শ।',
      fabricType: 'তসর সিল্ক',
      regularPrice: 480000, // ৳৪,৮০০
      salePrice: null,
      sellingUnit: 'piece',
      images: ['/product/saree2.png'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'SAR-TSR-GL02-12', size: '১২ হাত', color: 'সোনালী জলপাই', colorCode: '#A16207', stock: 8, reservedStock: 0 }
      ]
    },
    {
      name: 'প্রিমিয়াম ব্ল্যাক আবায়া বোরকা',
      slug: 'premium-black-abaya-borka',
      sku: 'ABY-BLK-001',
      categorySlug: 'abaya',
      productType: 'ready-made',
      description: 'উন্নত দুবাই চেরি কাপড়ে তৈরি মার্জিত ডিজাইনের কালো আবায়া বোরকা। আরামদায়ক ও নিখুঁত কাটিং।',
      fabricType: 'দুবাই চেরি জর্জেট',
      regularPrice: 360000, // ৳৩,৬০০
      salePrice: 320000,    // ৳৩,২০০
      sellingUnit: 'piece',
      images: ['/product/borka.png', '/product/borka2.png'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'ABY-BLK-001-52', size: '৫২', color: 'জেট ব্ল্যাক', colorCode: '#000000', stock: 6, reservedStock: 0 },
        { sku: 'ABY-BLK-001-54', size: '৫৪', color: 'জেট ব্ল্যাক', colorCode: '#000000', stock: 8, reservedStock: 0 }
      ]
    },
    {
      name: 'গোলাপি বুটিক টু-পিস',
      slug: 'pink-boutique-two-piece',
      sku: 'TWO-PNK-001',
      categorySlug: 'two-piece',
      productType: 'ready-made',
      description: 'রুচিশীল হালকা গোলাপি রঙের বুটিক টু-পিস। আধুনিক কুর্তি ও ট্রাউজারের নিখুঁত সমন্বয়।',
      fabricType: 'প্রিমিয়াম সুতি',
      regularPrice: 240000, // ৳২,৪০০
      salePrice: 215000,    // ৳২,১৫০
      sellingUnit: 'piece',
      images: ['/product/2pcs.png'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'TWO-PNK-001-M', size: 'M (৩৮)', color: 'গোলাপি', colorCode: '#DB2777', stock: 10, reservedStock: 0 }
      ]
    },
    {
      name: 'ক্লাসিক বেইজ টু-পিস',
      slug: 'classic-beige-two-piece',
      sku: 'TWO-BGE-002',
      categorySlug: 'two-piece',
      productType: 'ready-made',
      description: 'শান্ত ও মার্জিত বেইজ শেডের আধুনিক টু-পিস সেট। দৈনন্দিন ও অফিস পরিধানের উপযোগী।',
      fabricType: 'খাদি লিনেন',
      regularPrice: 220000, // ৳২,২০০
      salePrice: null,
      sellingUnit: 'piece',
      images: ['/product/2 pcs.png'],
      featured: false,
      status: 'active',
      variants: [
        { sku: 'TWO-BGE-002-L', size: 'L (৪০)', color: 'বেইজ', colorCode: '#D6D3D1', stock: 15, reservedStock: 0 }
      ]
    },
    {
      name: 'ল্যাভেন্ডার কটন থ্রি-পিস',
      slug: 'lavender-cotton-three-piece',
      sku: 'TP-LAV-001',
      categorySlug: 'three-piece',
      productType: 'ready-made',
      description: 'নরম সুতি কাপড়ের আকর্ষণীয় ল্যাভেন্ডার থ্রি-পিস সেট। কামিজ, সালোয়ার ও ম্যাচিং ওড়না।',
      fabricType: 'পিওর সুতি',
      regularPrice: 290000, // ৳২,৯০০
      salePrice: 265000,    // ৳২,৬৫০
      sellingUnit: 'piece',
      images: ['/product/3pcs.png'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'TP-LAV-001-FREE', size: 'ফ্রি সাইজ', color: 'ল্যাভেন্ডার', colorCode: '#C084FC', stock: 14, reservedStock: 0 }
      ]
    },
    {
      name: 'আকাশী ডিজিটাল প্রিন্ট থ্রি-পিস',
      slug: 'sky-blue-digital-print-three-piece',
      sku: 'TP-SKY-002',
      categorySlug: 'three-piece',
      productType: 'unstitched',
      description: 'আধুনিক ফ্লোরাল ডিজিটাল প্রিন্টের প্রিমিয়াম সুতি থ্রি-পিস। গরমে আরামদায়ক ও স্নিগ্ধ অনুভূতি।',
      fabricType: 'ডিজিটাল সুতি',
      regularPrice: 310000, // ৳৩,১০০
      salePrice: null,
      sellingUnit: 'piece',
      images: ['/product/3pcs 2.png'],
      featured: true,
      status: 'active',
      variants: [
        { sku: 'TP-SKY-002-FREE', size: 'ফ্রি সাইজ', color: 'আকাশী নীল', colorCode: '#0EA5E9', stock: 10, reservedStock: 0 }
      ]
    },
    {
      name: 'চারকোল প্যাটার্নড থ্রি-পিস',
      slug: 'charcoal-patterned-three-piece',
      sku: 'TP-CHR-003',
      categorySlug: 'three-piece',
      productType: 'ready-made',
      description: 'মার্জিত চারকোল রঙের ঐতিহ্যবাহী নকশার থ্রি-পিস সেট। নান্দনিক এমব্রয়ডারি কাজের আকর্ষণীয় উপস্থাপনা।',
      fabricType: 'সফট লন কটন',
      regularPrice: 325000, // ৳৩,২৫০
      salePrice: 295000,    // ৳২,৯৫০
      sellingUnit: 'piece',
      images: ['/product/3pcs3.png'],
      featured: false,
      status: 'active',
      variants: [
        { sku: 'TP-CHR-003-FREE', size: 'ফ্রি সাইজ', color: 'চারকোল', colorCode: '#374151', stock: 9, reservedStock: 0 }
      ]
    }
  ];

  let importedCount = 0;
  for (const item of productsToImport) {
    const { categorySlug, variants, ...prodFields } = item;
    const categoryId = categoryMap[categorySlug];
    if (!categoryId) {
      console.warn(`সতর্কতা: ক্যাটাগরি (${categorySlug}) পাওয়া যায়নি।`);
      continue;
    }

    // Upsert product idempotently
    let product = await Product.findOne({ sku: prodFields.sku });
    if (!product) {
      product = await Product.create({
        ...prodFields,
        categoryId
      });
      console.log(`✓ নতুন পণ্য তৈরি: ${product.name} (গ্যালারি: ${prodFields.images.length} টি ছবি)`);
      importedCount++;
    } else {
      // Update image gallery and fields while preserving existing manual edits
      product.images = prodFields.images;
      product.name = prodFields.name;
      product.description = prodFields.description;
      await product.save();
      console.log(`✓ বিদ্যমান পণ্য হালনাগাদ: ${product.name}`);
      importedCount++;
    }

    // Upsert variants
    for (const vData of variants) {
      const existingVariant = await ProductVariant.findOne({ sku: vData.sku });
      if (!existingVariant) {
        await ProductVariant.create({
          ...vData,
          productId: product._id,
          isActive: true
        });
        console.log(`   + ভ্যারিয়েন্ট যোগ: ${vData.sku} (${vData.size || vData.color})`);
      } else {
        existingVariant.stock = vData.stock;
        await existingVariant.save();
      }
    }
  }

  console.log(`\n=== পণ্য আমদানি সম্পন্ন: মোট ${importedCount} টি পণ্য ও তাদের ছবি সফলভাবে নিবন্ধিত হয়েছে ===\n`);
  await disconnectDB();
  process.exit(0);
}

if (require.main === module) {
  importProducts().catch((err) => {
    console.error('আমদানি ব্যর্থ হয়েছে:', err);
    process.exit(1);
  });
}

module.exports = { importProducts };
