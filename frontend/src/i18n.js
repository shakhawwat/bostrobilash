import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const savedLang = (() => {
  try {
    const val = localStorage.getItem('bb_language');
    if (val === 'en' || val === 'bn') return val;
  } catch {}
  return 'bn';
})();

const resources = {
  bn: {
    translation: {
      brand: {
        name: 'বস্ত্রবিলাস',
        tagline: 'আভিজাত্যের প্রতিটি বুনন',
        homeAria: 'বস্ত্রবিলাস হোম'
      },
      announcement: {
        text: 'আপনার পছন্দের পোশাক, আপনার নিজস্ব স্টাইল।'
      },
      nav: {
        home: 'প্রচ্ছদ',
        shop: 'সকল পণ্য',
        categories: 'ক্যাটাগরি',
        newArrivals: 'নতুন কালেকশন',
        specialOffers: 'বিশেষ অফার',
        trackOrder: 'অর্ডার ট্র্যাকিং',
        about: 'আমাদের সম্পর্কে',
        contact: 'যোগাযোগ',
        wishlist: 'পছন্দের তালিকা',
        cart: 'শপিং ব্যাগ',
        searchPlaceholder: 'পোশাক বা কালেকশন খুঁজুন...',
        searchAria: 'সার্চ ইনপুট',
        toggleMenu: 'মেনু টগল করুন',
        allCategories: 'সকল ক্যাটাগরি দেখুন',
        emptyBag: 'আপনার শপিং ব্যাগ খালি',
        adminDashboard: 'অ্যাডমিন ড্যাশবোর্ড'
      },
      hero: {
        badgeDefault: 'বস্ত্রবিলাসের বিশেষ আয়োজন',
        slide1Badge: 'বস্ত্রবিলাসের প্রিমিয়াম কালেকশন',
        slide1Title: 'ঐতিহ্যের ছোঁয়ায় আপনার সৌন্দর্য',
        slide1Desc: 'প্রতিটি পোশাকে থাকুক আপনার নিজস্ব গল্প ও আভিজাত্যের নিখুঁত ছোঁয়া। ঐতিহ্যবাহী বুনন শৈলীর আধুনিক সমাহার।',
        slide1Cta1: 'কালেকশন দেখুন',
        slide1Cta2: 'সকল পণ্য',
        slide2Badge: 'আভিজাত্যের প্রতিটি বুনন',
        slide2Title: 'আধুনিক রুচিতে নান্দনিক থ্রি-পিস',
        slide2Desc: 'দৈনন্দিন স্বাচ্ছন্দ্য ও উৎসবের আবহে প্রিমিয়াম ফেব্রিক ও এক্সক্লুসিভ ডিজাইনের অপূর্ব মেলবন্ধন।',
        slide2Cta1: 'থ্রি-পিস কালেকশন',
        slide2Cta2: 'সকল পণ্য',
        slide3Badge: 'পরিমার্জিত শালীনতা',
        slide3Title: 'প্রিমিয়াম আবায়া ও বোরকা সমাহার',
        slide3Desc: 'মার্জিত কাট ও নিখুঁত ফিনিশিংয়ে আধুনিক রুচিশীল নারীদের জন্য সেরা শালীন পোশাকের আয়োজন।',
        slide3Cta1: 'আবায়া দেখুন',
        slide3Cta2: 'সকল পণ্য',
        slide4Badge: 'ট্রেন্ডি ও ক্যাজুয়াল',
        slide4Title: 'আরামদায়ক ডিজাইনার টু-পিস',
        slide4Desc: 'দৈনন্দিন ব্যবহার ও কাজের পরিবেশের উপযোগী সেরা সুতি ও লিনেন কাপড়ের নিখুঁত টু-পিস।',
        slide4Cta1: 'টু-পিস দেখুন',
        slide4Cta2: 'সকল পণ্য',
        prevSlide: 'পূর্ববর্তী স্লাইড',
        nextSlide: 'পরবর্তী স্লাইড',
        pauseAuto: 'অটো স্লাইড থামান',
        playAuto: 'অটো স্লাইড চালান',
        slideIndicator: 'স্লাইড নম্বর'
      },
      sections: {
        categoriesTitle: 'ক্যাটাগরি সমূহ',
        categoriesSubtitle: 'আপনার পছন্দের ক্যাটাগরি বেছে নিন',
        viewAll: 'সবগুলো দেখুন',
        newArrivalsTitle: 'নতুন কালেকশন',
        newArrivalsSubtitle: 'সদ্য যুক্ত হওয়া ট্রেন্ডি ও এক্সক্লুসিভ পোশাক',
        featuredTitle: 'জনপ্রিয় কালেকশন',
        featuredSubtitle: 'গ্রাহকদের পছন্দের শীর্ষে থাকা পোশাকসমূহ',
        specialOffersTitle: 'বিশেষ অফার',
        specialOffersSubtitle: 'সীমিত সময়ের জন্য আকর্ষণীয় ছাড়',
        brandStoryTitle: 'বস্ত্রবিলাসের গল্প',
        relatedProducts: 'সম্পর্কিত পণ্যসমূহ'
      },
      product: {
        viewDetails: 'বিস্তারিত দেখুন',
        addToCart: 'ব্যাগে যুক্ত করুন',
        buyNow: 'এখনই কিনুন',
        inStock: 'স্টকে আছে',
        outOfStock: 'স্টক শেষ',
        sku: 'কোড',
        category: 'ক্যাটাগরি',
        fabric: 'ফেব্রিক',
        type: 'ধরন',
        unit: 'ইউনিট',
        size: 'সাইজ',
        color: 'রং',
        quantity: 'পরিমাণ',
        description: 'পণ্যের বিবরণ',
        specifications: 'বৈশিষ্ট্য ও স্পেসিফিকেশন',
        codBadge: 'ক্যাশ অন ডেলিভারি প্রযোজ্য',
        deliveryInfo: 'সারা দেশে হোম ডেলিভারি',
        selectSize: 'সাইজ নির্বাচন করুন',
        selectColor: 'রং নির্বাচন করুন',
        selectVariantPrompt: 'সাইজ ও রং নির্বাচন করুন',
        availableStock: 'উপলব্ধ স্টক',
        maxStockReached: 'সর্বোচ্চ স্টক সংখ্যা অতিক্রম করেছে',
        stockLimitAlert: 'দুঃখিত, স্টকে মাত্র {{count}}টি অবশিষ্ট রয়েছে।',
        addedToCartSuccess: 'পণ্যটি শপিং ব্যাগে যুক্ত হয়েছে!',
        addedToWishlistSuccess: 'পণ্যটি পছন্দের তালিকায় যুক্ত হয়েছে!',
        removedFromWishlist: 'পণ্যটি তালিকা থেকে সরানো হয়েছে।'
      },
      quickBuy: {
        title: 'এখনই কিনুন — ভ্যারিয়েন্ট নির্বাচন',
        unitPrice: 'একক মূল্য',
        totalPrice: 'মোট মূল্য',
        confirmAndProceed: 'চেকআউটে এগিয়ে যান',
        selectSizeColorWarning: 'অনুগ্রহ করে সাইজ ও রং নির্বাচন করুন।'
      },
      shop: {
        title: 'সকল পণ্য',
        foundCount: 'মোট {{count}} টি পোশাক পাওয়া গেছে',
        filterBy: 'ফিল্টার',
        sortBy: 'সাজান',
        sortNewest: 'নতুন কালেকশন',
        sortPriceLow: 'মূল্য: কম থেকে বেশি',
        sortPriceHigh: 'মূল্য: বেশি থেকে কম',
        sortName: 'নাম অনুসারে (ক-হ)',
        allCategories: 'সকল ক্যাটাগরি',
        priceRange: 'মূল্যের পরিসর',
        clearFilters: 'ফিল্টার রিসেট',
        noProductsFound: 'কোনো পোশাক পাওয়া যায়নি',
        noProductsDesc: 'অন্য কোনো কি-ওয়ার্ড দিয়ে আবার চেষ্টা করুন বা ফিল্টার পরিবর্তন করুন।'
      },
      cart: {
        title: 'শপিং ব্যাগ',
        emptyTitle: 'আপনার শপিং ব্যাগটি খালি!',
        emptyDesc: 'আপনার পছন্দের পোশাক যুক্ত করতে আমাদের কালেকশন ঘুরে দেখুন।',
        startShopping: 'কেনাকাটা শুরু করুন',
        item: 'টি পোশাক',
        orderSummary: 'অর্ডারের বিবরণ',
        subtotal: 'উপমোট',
        deliveryFee: 'ডেলিভারি চার্জ',
        calculatedAtCheckout: 'চেকআউটে নির্ধারিত হবে',
        free: 'ফ্রি',
        total: 'সর্বমোট',
        proceedToCheckout: 'চেকআউটে এগিয়ে যান',
        codNotice: 'ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে মূল্য পরিশোধ)',
        removeConfirm: 'আপনি কি ব্যাগ থেকে এই পণ্যটি সরাতে চান?'
      },
      checkout: {
        title: 'দ্রুত চেকআউট',
        subtitle: 'ক্যাশ অন ডেলিভারিতে সম্পূর্ণ নিশ্চিন্তে কেনাকাটা করুন',
        customerInfo: 'গ্রাহকের তথ্য',
        name: 'আপনার নাম',
        namePlaceholder: 'যেমন: ফারহানা আহমেদ',
        phone: 'মোবাইল নম্বর',
        phonePlaceholder: '০১XXXXXXXXX',
        altPhone: 'বিকল্প মোবাইল নম্বর (ঐচ্ছিক)',
        altPhonePlaceholder: '০১XXXXXXXXX',
        deliveryArea: 'ডেলিভারি এলাকা',
        selectArea: 'এলাকা নির্বাচন করুন',
        address: 'সম্পূর্ণ ডেলিভারি ঠিকানা',
        addressPlaceholder: 'বাসা/ফ্ল্যাট নং, রোড/মহল্লা, থানা ও জেলা',
        notes: 'ডেলিভারি নোট বা বিশেষ নির্দেশনা (ঐচ্ছিক)',
        notesPlaceholder: 'যেমন: বিকেল ৫টার পর ডেলিভারি দিন...',
        paymentMethod: 'পেমেন্ট পদ্ধতি',
        codTitle: 'ক্যাশ অন ডেলিভারি (COD)',
        codDesc: 'পণ্য হাতে পেয়ে ডেলিভারিম্যানকে মূল্য পরিশোধ করুন। কোনো অগ্রিম পেমেন্টের প্রয়োজন নেই।',
        orderItems: 'অর্ডারের পণ্যসমূহ',
        confirmOrder: 'অর্ডার নিশ্চিত করুন',
        processing: 'অর্ডার প্রক্রিয়াকরণ হচ্ছে...',
        directPurchaseBadge: 'সরাসরি ক্রয় (Buy Now)',
        standardCartBadge: 'শপিং ব্যাগ থেকে অর্ডার',
        validationErrors: {
          nameRequired: 'আপনার নাম আবশ্যক (কমপক্ষে ৩ অক্ষর)',
          phoneRequired: 'সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)',
          altPhoneInvalid: 'সঠিক ১১ ডিজিটের বিকল্প মোবাইল নম্বর দিন',
          zoneRequired: 'ডেলিভারি এলাকা নির্বাচন করুন',
          addressRequired: 'সম্পূর্ণ ডেলিভারি ঠিকানা দিন (কমপক্ষে ১০ অক্ষর)',
          termsRequired: 'নিয়মাবলীতে সম্মতি দেওয়া আবশ্যক'
        }
      },
      orderSuccess: {
        title: 'আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে!',
        subtitle: 'বস্ত্রবিলাসের সাথে থাকার জন্য ধন্যবাদ। আমরা দ্রুত আপনার অর্ডার প্রস্তুত করে পৌঁছে দেব।',
        orderNumber: 'অর্ডার নম্বর',
        memoNumber: 'মেমো নম্বর',
        orderDate: 'অর্ডারের তারিখ',
        status: 'বর্তমান অবস্থা',
        customerDetails: 'গ্রাহকের বিবরণ',
        paymentStatus: 'পেমেন্ট ও অর্ডারের অবস্থা',
        paymentMethod: 'পেমেন্ট পদ্ধতি',
        paymentCod: 'ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে পরিশোধ)',
        pricingSummary: 'মূল্য হিসাব',
        grandTotal: 'সর্বমোট প্রদেয়',
        downloadMemo: 'মেমো ডাউনলোড',
        printMemo: 'মেমো প্রিন্ট',
        trackOrder: 'অর্ডার ট্র্যাক করুন',
        continueShopping: 'আরও কেনাকাটা করুন',
        computerGeneratedNotice: 'এটি একটি কম্পিউটার-জেনারেটেড অর্ডার মেমো। কোনো সহায়তার জন্য যোগাযোগ করুন: {{phone}} | ইমেইল: {{email}}',
        thankYouNote: 'বস্ত্রবিলাসের সঙ্গে থাকার জন্য ধন্যবাদ। পণ্য গ্রহণের সময় সর্বমোট মূল্য পরিশোধ করুন।'
      },
      trackOrder: {
        title: 'অর্ডার ট্র্যাকিং',
        subtitle: 'আপনার অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে বর্তমান অবস্থা জানুন',
        orderNumberLabel: 'অর্ডার নম্বর',
        orderNumberPlaceholder: 'যেমন: BB-261126-0001',
        phoneLabel: 'মোবাইল নম্বর',
        phonePlaceholder: 'অর্ডারে ব্যবহৃত মোবাইল নম্বর',
        submitBtn: 'অর্ডার খুঁজুন',
        searching: 'খোঁজা হচ্ছে...',
        notFound: 'অর্ডার পাওয়া যায়নি। অনুগ্রহ করে সঠিক তথ্য প্রদান করুন।',
        rateLimit: 'অতিরিক্ত অনুরোধ করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
        timelineTitle: 'অর্ডার অগ্রগতি',
        supportHelp: 'অর্ডার বা ডেলিভারি সংক্রান্ত যেকোনো সহায়তায় সরাসরি যোগাযোগ করুন:'
      },
      orderStatus: {
        pending: 'অর্ডার গ্রহণ করা হয়েছে',
        confirmed: 'অর্ডার নিশ্চিত হয়েছে',
        processing: 'প্রস্তুত করা হচ্ছে',
        packed: 'প্যাকেজিং সম্পন্ন',
        shipped: 'কুরিয়ারে পাঠানো হয়েছে',
        delivered: 'ডেলিভারি সম্পন্ন',
        cancelled: 'অর্ডার বাতিল',
        returned: 'পণ্য ফেরত এসেছে',
        paid: 'পরিশোধিত',
        unpaid: 'অপরিশোধিত'
      },
      footer: {
        aboutStore: 'ঐতিহ্যবাহী বুনন শৈলী ও আধুনিক রুচির সমন্বয়ে প্রিমিয়াম পোশাকের একমাত্র নির্ভরযোগ্য প্রতিষ্ঠান।',
        quickLinks: 'প্রয়োজনীয় লিংক',
        categories: 'ক্যাটাগরি',
        customerCare: 'গ্রাহক সেবা',
        contact: 'যোগাযোগ',
        privacyPolicy: 'গোপনীয়তা নীতি',
        terms: 'ব্যবহারের শর্তাবলি',
        returnPolicy: 'রিটার্ন ও এক্সচেঞ্জ নীতি',
        faq: 'সচরাচর জিজ্ঞাসা',
        allRightsReserved: 'সর্বস্বত্ব সংরক্ষিত।'
      },
      common: {
        loading: 'লোড হচ্ছে...',
        errorTitle: 'কিছু একটা সমস্যা হয়েছে',
        tryAgain: 'পুনরায় চেষ্টা করুন',
        backToHome: 'হোমে ফিরে যান',
        dialDirect: 'সরাসরি কল করুন',
        sendWhatsApp: 'হোয়াটসঅ্যাপে মেসেজ পাঠান',
        sendEmail: 'ইমেইল পাঠান',
        openWebsite: 'ওয়েবসাইটে ভিজিট করুন',
        share: 'শেয়ার করুন',
        close: 'বন্ধ করুন',
        bdtCurrency: '৳'
      }
    }
  },
  en: {
    translation: {
      brand: {
        name: 'Bostrobilash',
        tagline: 'Elegance in Every Weave',
        homeAria: 'Bostrobilash Home'
      },
      announcement: {
        text: 'Your preferred attire, your unique style.'
      },
      nav: {
        home: 'Home',
        shop: 'All Products',
        categories: 'Categories',
        newArrivals: 'New Arrivals',
        specialOffers: 'Special Offers',
        trackOrder: 'Track Order',
        about: 'About Us',
        contact: 'Contact',
        wishlist: 'Wishlist',
        cart: 'Shopping Bag',
        searchPlaceholder: 'Search attire or collections...',
        searchAria: 'Search input',
        toggleMenu: 'Toggle menu',
        allCategories: 'Browse All Categories',
        emptyBag: 'Your shopping bag is empty',
        adminDashboard: 'Admin Dashboard'
      },
      hero: {
        badgeDefault: "Bostrobilash's Special Collection",
        slide1Badge: "Bostrobilash's Premium Collection",
        slide1Title: 'Your Beauty Touched by Tradition',
        slide1Desc: 'Every outfit weaves your unique story and timeless grace. A harmonious blend of heritage weaving and modern elegance.',
        slide1Cta1: 'Explore Collection',
        slide1Cta2: 'All Products',
        slide2Badge: 'Elegance in Every Weave',
        slide2Title: 'Aesthetic Three-Piece in Modern Taste',
        slide2Desc: 'An exquisite harmony of premium fabric and exclusive design for daily comfort and festive charm.',
        slide2Cta1: 'Three-Piece Collection',
        slide2Cta2: 'All Products',
        slide3Badge: 'Refined Modesty',
        slide3Title: 'Premium Abaya & Borka Collection',
        slide3Desc: 'Modest festive and daily wear featuring graceful cuts and meticulous tailoring for modern women.',
        slide3Cta1: 'Explore Abayas',
        slide3Cta2: 'All Products',
        slide4Badge: 'Trendy & Casual',
        slide4Title: 'Comfortable Designer Two-Piece',
        slide4Desc: 'Finest cotton and linen two-piece sets tailored for everyday wear and professional environments.',
        slide4Cta1: 'Explore Two-Piece',
        slide4Cta2: 'All Products',
        prevSlide: 'Previous Slide',
        nextSlide: 'Next Slide',
        pauseAuto: 'Pause Slideshow',
        playAuto: 'Play Slideshow',
        slideIndicator: 'Slide Number'
      },
      sections: {
        categoriesTitle: 'Browse Categories',
        categoriesSubtitle: 'Select from our authentic clothing categories',
        viewAll: 'View All',
        newArrivalsTitle: 'New Arrivals',
        newArrivalsSubtitle: 'Freshly released trendy and exclusive collections',
        featuredTitle: 'Featured Collection',
        featuredSubtitle: 'Customer favorites and highly acclaimed attire',
        specialOffersTitle: 'Special Offers',
        specialOffersSubtitle: 'Exclusive limited-time seasonal discounts',
        brandStoryTitle: 'The Story of Bostrobilash',
        relatedProducts: 'Related Products'
      },
      product: {
        viewDetails: 'View Details',
        addToCart: 'Add to Bag',
        buyNow: 'Buy Now',
        inStock: 'In Stock',
        outOfStock: 'Out of Stock',
        sku: 'Code',
        category: 'Category',
        fabric: 'Fabric',
        type: 'Type',
        unit: 'Unit',
        size: 'Size',
        color: 'Color',
        quantity: 'Quantity',
        description: 'Product Description',
        specifications: 'Specifications & Attributes',
        codBadge: 'Cash on Delivery Available',
        deliveryInfo: 'Nationwide Home Delivery',
        selectSize: 'Select Size',
        selectColor: 'Select Color',
        selectVariantPrompt: 'Please select size and color',
        availableStock: 'Available Stock',
        maxStockReached: 'Reached maximum available stock',
        stockLimitAlert: 'Sorry, only {{count}} items remaining in stock.',
        addedToCartSuccess: 'Added to your shopping bag!',
        addedToWishlistSuccess: 'Added to your wishlist!',
        removedFromWishlist: 'Removed from your wishlist.'
      },
      quickBuy: {
        title: 'Buy Now — Select Variant',
        unitPrice: 'Unit Price',
        totalPrice: 'Total Price',
        confirmAndProceed: 'Proceed to Checkout',
        selectSizeColorWarning: 'Please select both size and color to proceed.'
      },
      shop: {
        title: 'All Products',
        foundCount: 'Total {{count}} items found',
        filterBy: 'Filter',
        sortBy: 'Sort By',
        sortNewest: 'New Arrivals',
        sortPriceLow: 'Price: Low to High',
        sortPriceHigh: 'Price: High to Low',
        sortName: 'By Name (A-Z)',
        allCategories: 'All Categories',
        priceRange: 'Price Range',
        clearFilters: 'Reset Filters',
        noProductsFound: 'No products found',
        noProductsDesc: 'Try searching with different keywords or resetting your filter criteria.'
      },
      cart: {
        title: 'Shopping Bag',
        emptyTitle: 'Your shopping bag is empty!',
        emptyDesc: 'Explore our curated collections to add your favorite clothing items.',
        startShopping: 'Start Shopping',
        item: 'item(s)',
        orderSummary: 'Order Summary',
        subtotal: 'Subtotal',
        deliveryFee: 'Delivery Fee',
        calculatedAtCheckout: 'Calculated at checkout',
        free: 'Free',
        total: 'Total Amount',
        proceedToCheckout: 'Proceed to Checkout',
        codNotice: 'Cash on Delivery (Pay upon receiving products)',
        removeConfirm: 'Are you sure you want to remove this item from your bag?'
      },
      checkout: {
        title: 'Guest Checkout',
        subtitle: 'Shop with full confidence using Cash on Delivery',
        customerInfo: 'Customer Details',
        name: 'Full Name',
        namePlaceholder: 'e.g. Farhana Ahmed',
        phone: 'Mobile Phone',
        phonePlaceholder: '01XXXXXXXXX',
        altPhone: 'Alternative Phone (Optional)',
        altPhonePlaceholder: '01XXXXXXXXX',
        deliveryArea: 'Delivery Area',
        selectArea: 'Select Delivery Area',
        address: 'Full Delivery Address',
        addressPlaceholder: 'House/Flat No, Road, Area/Thana, and District',
        notes: 'Delivery Notes or Special Instructions (Optional)',
        notesPlaceholder: 'e.g. Please deliver after 5:00 PM...',
        paymentMethod: 'Payment Method',
        codTitle: 'Cash on Delivery (COD)',
        codDesc: 'Pay directly to the courier upon receiving your parcel. No advance payment required.',
        orderItems: 'Order Items',
        confirmOrder: 'Confirm Order',
        processing: 'Processing Order...',
        directPurchaseBadge: 'Direct Purchase (Buy Now)',
        standardCartBadge: 'Order from Shopping Bag',
        validationErrors: {
          nameRequired: 'Name is required (at least 3 characters)',
          phoneRequired: 'Valid 11-digit Bangladeshi mobile number required (e.g. 017XXXXXXXX)',
          altPhoneInvalid: 'Valid 11-digit alternative mobile number required',
          zoneRequired: 'Please select a delivery area',
          addressRequired: 'Detailed delivery address is required (at least 10 characters)',
          termsRequired: 'You must agree to the terms and conditions'
        }
      },
      orderSuccess: {
        title: 'Your Order Has Been Successfully Placed!',
        subtitle: 'Thank you for choosing Bostrobilash. We will carefully prepare and deliver your parcel.',
        orderNumber: 'Order ID',
        memoNumber: 'Memo No',
        orderDate: 'Order Date',
        status: 'Order Status',
        customerDetails: 'Customer Details',
        paymentStatus: 'Payment & Order Status',
        paymentMethod: 'Payment Method',
        paymentCod: 'Cash on Delivery (Pay upon delivery)',
        pricingSummary: 'Pricing Summary',
        grandTotal: 'Grand Total Payable',
        downloadMemo: 'Download Memo',
        printMemo: 'Print Memo',
        trackOrder: 'Track Order',
        continueShopping: 'Continue Shopping',
        computerGeneratedNotice: 'This is a computer-generated order memo. For any inquiries, contact: {{phone}} | Email: {{email}}',
        thankYouNote: 'Thank you for shopping with Bostrobilash. Please pay the total amount upon parcel delivery.'
      },
      trackOrder: {
        title: 'Track Order',
        subtitle: 'Enter your Order ID and Mobile Number to check real-time status',
        orderNumberLabel: 'Order ID',
        orderNumberPlaceholder: 'e.g. BB-261126-0001',
        phoneLabel: 'Mobile Phone',
        phonePlaceholder: 'Mobile number used during order placement',
        submitBtn: 'Search Order',
        searching: 'Searching...',
        notFound: 'Order not found. Please verify your Order ID and Mobile number.',
        rateLimit: 'Too many requests. Please wait a moment and try again.',
        timelineTitle: 'Order Timeline',
        supportHelp: 'For immediate order or delivery assistance, contact us directly:'
      },
      orderStatus: {
        pending: 'Order Received',
        confirmed: 'Order Confirmed',
        processing: 'In Preparation',
        packed: 'Packaging Completed',
        shipped: 'Shipped via Courier',
        delivered: 'Delivered',
        cancelled: 'Order Cancelled',
        returned: 'Parcel Returned',
        paid: 'Paid',
        unpaid: 'Unpaid'
      },
      footer: {
        aboutStore: 'Your premier destination for timeless traditional attire crafted with heritage weaving and modern taste.',
        quickLinks: 'Quick Links',
        categories: 'Categories',
        customerCare: 'Customer Care',
        contact: 'Contact Us',
        privacyPolicy: 'Privacy Policy',
        terms: 'Terms of Service',
        returnPolicy: 'Return & Exchange Policy',
        faq: 'FAQs',
        allRightsReserved: 'All rights reserved.'
      },
      common: {
        loading: 'Loading...',
        errorTitle: 'Something went wrong',
        tryAgain: 'Try Again',
        backToHome: 'Back to Home',
        dialDirect: 'Call Directly',
        sendWhatsApp: 'Message on WhatsApp',
        sendEmail: 'Send Email',
        openWebsite: 'Visit Website',
        share: 'Share',
        close: 'Close',
        bdtCurrency: '৳'
      }
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLang,
    fallbackLng: 'bn',
    interpolation: {
      escapeValue: false
    }
  });

// Synchronize document lang attribute
if (typeof document !== 'undefined') {
  document.documentElement.lang = savedLang;
}

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem('bb_language', lng);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lng;
    }
    window.dispatchEvent(new CustomEvent('bb_language_changed', { detail: lng }));
  } catch {}
});

export default i18n;
