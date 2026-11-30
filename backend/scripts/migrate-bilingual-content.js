require('dotenv').config();
const mongoose = require('mongoose');
const { Product, Category, ProductVariant, Banner } = require('../src/models');

const categoryTranslations = {
  'saree': {
    nameEn: 'Saree',
    descriptionEn: 'Traditional and festive sarees woven with timeless elegance and authentic heritage craftsmanship.'
  },
  'three-piece': {
    nameEn: 'Three-Piece',
    descriptionEn: 'Premium unstitched and ready-to-wear three-piece suits for comfort, elegance, and daily grace.'
  },
  'two-piece': {
    nameEn: 'Two-Piece',
    descriptionEn: 'Comfortable and stylish daily wear designer two-piece collections crafted with pure fabrics.'
  },
  'kurti': {
    nameEn: 'Kurti',
    descriptionEn: 'Modern cut, stylish and elegant embroidered kurtis suitable for celebrations and everyday comfort.'
  },
  'abaya': {
    nameEn: 'Abaya',
    descriptionEn: 'Graceful Dubai cherry abayas and modest festive borkas tailored with refined cuts.'
  },
  'fabric': {
    nameEn: 'Fabric',
    descriptionEn: 'Finest quality unstitched fabrics ideal for custom tailoring and personalized attire.'
  },
  'orna': {
    nameEn: 'Orna',
    descriptionEn: 'Lightweight and elegant sequence dupattas and stoles that complement any traditional dress.'
  },
  'handcraft': {
    nameEn: 'Handcrafted Wear',
    descriptionEn: 'Exquisite traditional handcrafted clothing showcasing artisan craftsmanship and artistic stitches.'
  }
};

const productTranslations = {
  'premium-jamdani-saree': {
    nameEn: 'Jamdani Saree',
    fabricTypeEn: 'Cotton Jamdani',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Traditional Dhakai Jamdani saree woven meticulously with fine cotton threads, capturing timeless elegance.'
  },
  'cotton-three-piece': {
    nameEn: 'Aarong Cotton Three-Piece',
    fabricTypeEn: '100% Pure Cotton',
    productTypeEn: 'Unstitched',
    descriptionEn: 'Premium quality pure cotton three-piece. Cool and breathable for summer with sophisticated aesthetics.'
  },
  'silk-embroidery-kurti': {
    nameEn: 'Silk Embroidery Kurti',
    fabricTypeEn: 'Art Silk',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Gorgeous art silk kurti adorned with intricate embroidery work, perfect for festive gatherings.'
  },
  'premium-dubai-abaya': {
    nameEn: 'Premium Dubai Abaya',
    fabricTypeEn: 'Dubai Cherry Georgette',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Elegant Dubai cherry georgette abaya featuring a graceful cut, smooth texture, and fluid drape.'
  },
  'traditional-khadi-two-piece': {
    nameEn: 'Traditional Khadi Two-Piece',
    fabricTypeEn: 'Khadi Cotton',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Authentic handwoven Comilla khadi two-piece set designed for lasting comfort and refined taste.'
  },
  'handloom-tussar-saree': {
    nameEn: 'Handloom Tussar Saree',
    fabricTypeEn: 'Tussar Silk',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Pure handwoven Tussar silk saree embodying regal splendor, subtle luster, and gentle comfort.'
  },
  'pure-linen-unstitched-fabric': {
    nameEn: 'Pure Linen Unstitched Fabric',
    fabricTypeEn: 'Pure Linen',
    productTypeEn: 'Unstitched',
    descriptionEn: 'European grade pure linen fabric suitable for bespoke shirts, panjabis, or premium kameez.'
  },
  'chiffon-sequence-orna': {
    nameEn: 'Chiffon Sequence Orna',
    fabricTypeEn: 'Chiffon',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Lightweight and delicate soft chiffon dupatta embellished with subtle, sparkling sequence work.'
  },
  'red-dhakai-jamdani-saree': {
    nameEn: 'Red Dhakai Jamdani Saree',
    fabricTypeEn: 'Cotton Jamdani',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Authentic crimson Dhakai Jamdani saree woven with fine cotton threads, perfect for weddings and heritage celebrations.'
  },
  'golden-tussar-silk-saree': {
    nameEn: 'Golden Tussar Silk Saree',
    fabricTypeEn: 'Tussar Silk',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Refined golden hue pure Tussar silk saree offering radiant sheen, smooth drape, and timeless charm.'
  },
  'premium-black-abaya-borka': {
    nameEn: 'Premium Black Abaya Borka',
    fabricTypeEn: 'Dubai Cherry Georgette',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Crafted from premium Dubai cherry georgette, this classic black abaya borka offers modest sophistication and optimal comfort.'
  },
  'pink-boutique-two-piece': {
    nameEn: 'Pink Boutique Two-Piece',
    fabricTypeEn: 'Premium Cotton',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Sophisticated pastel pink boutique two-piece set featuring a modern kurti and tailored trousers.'
  },
  'classic-beige-two-piece': {
    nameEn: 'Classic Beige Two-Piece',
    fabricTypeEn: 'Khadi Linen',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Calm and dignified beige shade modern two-piece set designed for daily professionalism and casual wear.'
  },
  'lavender-cotton-three-piece': {
    nameEn: 'Lavender Cotton Three-Piece',
    fabricTypeEn: 'Pure Cotton',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Soothing lavender pure cotton three-piece set complete with kameez, salwar, and matching dupatta.'
  },
  'sky-blue-digital-print-three-piece': {
    nameEn: 'Sky Blue Digital Print Three-Piece',
    fabricTypeEn: 'Digital Cotton',
    productTypeEn: 'Unstitched',
    descriptionEn: 'Contemporary floral digital print pure cotton three-piece suit offering lightweight ease and breathable summer comfort.'
  },
  'charcoal-patterned-three-piece': {
    nameEn: 'Charcoal Patterned Three-Piece',
    fabricTypeEn: 'Soft Lawn Cotton',
    productTypeEn: 'Ready-made',
    descriptionEn: 'Refined charcoal tone three-piece ensemble adorned with tasteful heritage embroidery and artisan aesthetics.'
  }
};

const variantSizeMap = {
  '১২ হাত': '12 Haat',
  'ফ্রি সাইজ': 'Free Size',
  'M (৩৮)': 'M (38)',
  'L (৪০)': 'L (40)',
  '৫২': '52',
  '৫৪': '54',
  'M': 'M',
  'বহর ৫৮ ইঞ্চি': 'Width 58 Inch',
  '৫ হাত': '5 Haat'
};

const variantColorMap = {
  'লাল': 'Red',
  'নীল': 'Blue',
  'পেস্ট': 'Paste',
  'মেরুন': 'Maroon',
  'কালো': 'Black',
  'অফ-হোয়াইট': 'Off-White',
  'গোল্ডেন': 'Golden',
  'সাদা': 'White',
  'গাঢ় লাল': 'Deep Red',
  'সোনালী জলপাই': 'Golden Olive',
  'জেট ব্ল্যাক': 'Jet Black',
  'গোলাপি': 'Pink',
  'বেইজ': 'Beige',
  'ল্যাভেন্ডার': 'Lavender',
  'আকাশী নীল': 'Sky Blue',
  'চারকোল': 'Charcoal'
};

async function migrate() {
  const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bostrobilash';
  await mongoose.connect(mongoUrl);
  console.log('Connected to MongoDB for bilingual content migration');

  // 1. Update Categories
  for (const [slug, data] of Object.entries(categoryTranslations)) {
    const res = await Category.updateOne({ slug }, { $set: data });
    console.log(`Category [${slug}]: updated ${res.modifiedCount}`);
  }

  // 2. Update Products
  for (const [slug, data] of Object.entries(productTranslations)) {
    const res = await Product.updateOne({ slug }, { $set: data });
    console.log(`Product [${slug}]: updated ${res.modifiedCount}`);
  }

  // 3. Update Variants
  const variants = await ProductVariant.find({});
  for (const v of variants) {
    const sizeEn = variantSizeMap[v.size] || v.size;
    const colorEn = variantColorMap[v.color] || v.color;
    await ProductVariant.updateOne(
      { _id: v._id },
      { $set: { sizeEn, colorEn } }
    );
  }
  console.log(`Updated ${variants.length} product variants with sizeEn and colorEn`);

  // 4. Update Banners
  await Banner.updateMany(
    {},
    {
      $set: {
        titleEn: 'Your Beauty Touched by Tradition',
        subtitleEn: "Bostrobilash's Premium Collection",
        buttonTextEn: 'Explore Collection'
      }
    }
  );
  console.log('Updated banners with English translations');

  await mongoose.disconnect();
  console.log('Bilingual content migration completed successfully');
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
