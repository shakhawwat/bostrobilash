const mongoose = require('mongoose');
const { ChatFAQ, ChatSettings } = require('../src/models');
require('dotenv').config();

const initialFAQs = [
  {
    questionBn: 'অর্ডার করার নিয়ম কী?',
    questionEn: 'How to place an order?',
    answerBn: 'পছন্দের পোশাকটি বেছে নিয়ে "এখনই কিনুন" বা "ব্যাগে যোগ করুন" বাটনে ক্লিক করুন। এরপর চেকআউট পেজে গিয়ে আপনার নাম, সঠিক মোবাইল নম্বর ও সম্পূর্ণ ডেলিভারি ঠিকানা দিয়ে "অর্ডার নিশ্চিত করুন" বাটনে ক্লিক করলেই আপনার অর্ডার সম্পন্ন হবে। কোনো অগ্রিম পেমেন্টের প্রয়োজন নেই!',
    answerEn: 'Select your preferred outfit and click "Buy Now" or "Add to Bag". Then proceed to checkout, enter your name, mobile number, and delivery address, and click "Confirm Order". No advance payment is needed!',
    keywords: ['order', 'order korar niyom', 'order kivabe korbo', 'kivabe kinbo', 'buying process', 'how to order', 'order নিয়ম', 'অর্ডার করার নিয়ম', 'কেনাকাটা'],
    category: 'order',
    priority: 10,
    displayOrder: 1,
    pageLink: '/shop',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'আমার অর্ডার ট্র্যাক করব কীভাবে?',
    questionEn: 'How to track my order?',
    answerBn: 'আমাদের ওয়েবসাইটের উপরের মেন্যু থেকে "অর্ডার ট্র্যাক" পেজে যান। আপনার অর্ডার আইডি (যেমন: BB-2026-XXXX) এবং যে ফোন নম্বর দিয়ে অর্ডার করেছিলেন তা দিয়ে সার্চ করলেই বর্তমান স্ট্যাটাস দেখতে পাবেন।',
    answerEn: 'Go to the "Track Order" page from the top navigation. Enter your Order ID (e.g. BB-2026-XXXX) and the phone number used during checkout to view the real-time status.',
    keywords: ['track', 'order tracking', 'order kothay', 'order koi', 'status', 'kothay ache', 'tracking', 'ট্র্যাক', 'অর্ডার ট্র্যাকিং', 'অর্ডার কোথায়'],
    category: 'order',
    priority: 9,
    displayOrder: 2,
    pageLink: '/track-order',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'ডেলিভারি চার্জ কত?',
    questionEn: 'What is the delivery charge?',
    answerBn: 'ঢাকা সিটির ভেতরে ডেলিভারি চার্জ ৮০ টাকা এবং ঢাকা সিটির বাইরে সারা বাংলাদেশে ১৫০ টাকা। কোনো লুকানো চার্জ নেই।',
    answerEn: 'Delivery charge is ৳80 inside Dhaka city, and ৳150 anywhere outside Dhaka across Bangladesh. No hidden fees.',
    keywords: ['delivery charge', 'delivery fee', 'charge koto', 'delivery koto', 'shipping charge', 'khoroch', 'ডেলিভারি চার্জ', 'চার্জ কত', 'খরচ কত', 'ডেলিভারি ফি'],
    category: 'delivery',
    priority: 8,
    displayOrder: 3,
    pageLink: '/delivery-info',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'অর্ডার পেতে কত দিন সময় লাগে?',
    questionEn: 'How long does delivery take?',
    answerBn: 'ঢাকা সিটির ভেতরে ২ থেকে ৩ কার্যদিবস এবং ঢাকার বাইরে সারা বাংলাদেশে ৩ থেকে ৫ কার্যদিবসের মধ্যে আপনার ঠিকানায় পোশাক পৌঁছে দেওয়া হয়।',
    answerEn: 'Delivery typically takes 2-3 business days inside Dhaka city, and 3-5 business days across Bangladesh outside Dhaka.',
    keywords: ['delivery time', 'koto din', 'somoy', 'kobe pabo', 'how long', 'delivery somoy', 'কত দিন', 'কবে পাবো', 'সময়', 'ডেলিভারি সময়'],
    category: 'delivery',
    priority: 7,
    displayOrder: 4,
    pageLink: '/delivery-info',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'পেমেন্ট পদ্ধতি কী কী আছে?',
    questionEn: 'What are the available payment methods?',
    answerBn: 'আমরা শতভাগ ক্যাশ অন ডেলিভারি (Cash on Delivery) প্রদান করি। পোশাক হাতে পেয়ে দেখে মূল্য পরিশোধ করবেন। কোনো অগ্রিম পেমেন্ট বা অনলাইন গেটওয়ের ঝামেলা নেই।',
    answerEn: 'We provide 100% Cash on Delivery (COD). You pay in cash only after receiving and inspecting your outfit. No advance payment required!',
    keywords: ['payment', 'cod', 'cash on delivery', 'taka kivabe dibo', 'advance', 'payment method', 'পেমেন্ট পদ্ধতি', 'ক্যাশ অন ডেলিভারি', 'টাকা কীভাবে দিব', 'অগ্রিম'],
    category: 'payment',
    priority: 6,
    displayOrder: 5,
    pageLink: '/faq',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'সাইজ ও মাপ কীভাবে নির্বাচন করব?',
    questionEn: 'How to choose size and measurement?',
    answerBn: 'প্রতিটি পোশাকের বিস্তারিত পেজে আমাদের সাইজ গাইড দেওয়া আছে। আপনি বুক, কোমর ও লম্বার মাপ মিলিয়ে উপযুক্ত সাইজ নির্বাচন করতে পারেন। কোনো বিভ্রান্তি থাকলে আমাদের প্রতিনিধির সহায়তা নিতে পারেন।',
    answerEn: 'Each product details page includes an accurate size chart with bust, waist, and length measurements. You can also chat with our agent for sizing advice.',
    keywords: ['size', 'map', 'measurement', 'size chart', 'fit', 'size koto', 'সাইজ', 'মাপ', 'সাইজ চার্ট'],
    category: 'product',
    priority: 5,
    displayOrder: 6,
    pageLink: '/faq',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'পণ্য ফেরত বা পরিবর্তন করার নিয়ম কী?',
    questionEn: 'What is the return and exchange policy?',
    answerBn: 'পোশাক হাতে পাওয়ার পর সাইজ বা রঙের কোনো ত্রুটি থাকলে ডেলিভারিম্যানের উপস্থিতিতে অথবা সর্বোচ্চ ৭ দিনের মধ্যে আমাদের জানালে দ্রুত পরিবর্তন (Exchange) করে দেওয়া হয়। পণ্য অবশ্যই অব্যবহৃত ও মূল ট্যাগযুক্ত থাকতে হবে।',
    answerEn: 'If there is any size issue or defect, you can exchange the item within 7 days of delivery or right in front of the courier agent. Item must be unworn and in original condition with tags.',
    keywords: ['return', 'exchange', 'ferot', 'bodlano', 'change', 'replacement', 'ফেরত', 'পরিবর্তন', 'রিটার্ন', 'এক্সচেঞ্জ'],
    category: 'return',
    priority: 4,
    displayOrder: 7,
    pageLink: '/return-policy',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'অর্ডার বাতিল করব কীভাবে?',
    questionEn: 'How can I cancel an order?',
    answerBn: 'অর্ডার প্রেরণের (Shipped) পূর্বে বাতিল করতে চাইলে সরাসরি আমাদের কাস্টমার কেয়ার নম্বর (+8801791819719) বা হোয়াটসঅ্যাপে মেসেজ দিয়ে অর্ডার আইডি জানালে সঙ্গে সঙ্গে বাতিল করে দেওয়া হবে।',
    answerEn: 'To cancel your order before it has been shipped, call our support number (+8801791819719) or send a message on WhatsApp with your Order ID.',
    keywords: ['cancel', 'batil', 'order cancel', 'cancelling', 'বাতিল', 'অর্ডার বাতিল'],
    category: 'order',
    priority: 3,
    displayOrder: 8,
    pageLink: '/contact',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'অর্ডার মেমো কোথায় পাব?',
    questionEn: 'Where can I find my order memo?',
    answerBn: 'অর্ডার কনফার্ম করার পর সাথে সাথেই স্ক্রিনে ডাউনলোড ও প্রিন্ট করার মতো মেমো দেখতে পাবেন। এছাড়া আপনার অর্ডার ট্র্যাকিং পেজ থেকেও যেকোনো সময় মেমো দেখা ও সংগ্রহ করা যায়।',
    answerEn: 'Immediately after placing your order, a printable digital memo appears on screen. You can also view and download it at any time from the Track Order page.',
    keywords: ['memo', 'receipt', 'invoice', 'order memo', 'roshid', 'মেমো', 'রসিদ', 'ইনভয়েস', 'অর্ডার মেমো'],
    category: 'order',
    priority: 2,
    displayOrder: 9,
    pageLink: '/track-order',
    isActive: true,
    showAsQuickReply: true,
  },
  {
    questionBn: 'প্রতিনিধির সাথে কথা বলুন',
    questionEn: 'Chat with a representative',
    answerBn: 'আমাদের কাস্টমার কেয়ার প্রতিনিধির সাথে কথা বলতে নিচে "প্রতিনিধির সাথে কথা বলুন" অপশনটি বেছে নিন অথবা সরাসরি হোয়াটসঅ্যাপে যোগাযোগ করুন: +8801791819719।',
    answerEn: 'To talk to our customer support representative, select "Chat with an Agent" below or reach out directly on WhatsApp at +8801791819719.',
    keywords: ['agent', 'human', 'kotha bolbo', 'support', 'protinidhi', 'help', 'manush', 'live support', 'প্রতিনিধি', 'কথা বলব', 'সাপোর্ট', 'এজেন্ট'],
    category: 'general',
    priority: 1,
    displayOrder: 10,
    pageLink: '/contact',
    isActive: true,
    showAsQuickReply: true,
  },
];

async function seedChat() {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bostrobilash';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB for Chat Seeding');

  // Check Settings
  let settings = await ChatSettings.findOne();
  if (!settings) {
    settings = await ChatSettings.create({});
    console.log('Created default ChatSettings');
  } else {
    console.log('ChatSettings already exist');
  }

  // Seed FAQs
  for (const item of initialFAQs) {
    const existing = await ChatFAQ.findOne({ questionBn: item.questionBn });
    if (!existing) {
      await ChatFAQ.create(item);
      console.log(`Created FAQ: ${item.questionBn}`);
    } else {
      await ChatFAQ.updateOne({ _id: existing._id }, { $set: item });
      console.log(`Updated FAQ: ${item.questionBn}`);
    }
  }

  console.log('Chat seeding completed successfully.');
  await mongoose.disconnect();
}

if (require.main === module) {
  seedChat().catch((err) => {
    console.error('Seeding error:', err);
    process.exit(1);
  });
}

module.exports = { seedChat, initialFAQs };
