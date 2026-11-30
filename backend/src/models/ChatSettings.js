const mongoose = require('mongoose');

const chatSettingsSchema = new mongoose.Schema(
  {
    chatbotEnabled: {
      type: Boolean,
      default: true,
    },
    humanSupportEnabled: {
      type: Boolean,
      default: true,
    },
    supportAvailable: {
      type: Boolean,
      default: true,
    },
    businessHoursStart: {
      type: String,
      default: '09:00',
    },
    businessHoursEnd: {
      type: String,
      default: '22:00',
    },
    businessDays: {
      type: [String],
      default: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    },
    welcomeMessageBn: {
      type: String,
      default: 'আসসালামু আলাইকুম! বস্ত্রবিলাস সহায়তায় আপনাকে স্বাগতম। আমি আপনাকে কীভাবে সাহায্য করতে পারি?',
    },
    welcomeMessageEn: {
      type: String,
      default: 'Assalamu Alaikum! Welcome to Bostrobilash Support. How can we help you today?',
    },
    offlineMessageBn: {
      type: String,
      default: 'আমাদের প্রতিনিধিরা এখন অফলাইনে আছেন। আপনার বার্তাটি লিখে রাখুন, আমরা দ্রুত উত্তর দেব। অথবা জরুরি প্রয়োজনে আমাদের হোয়াটসঅ্যাপে যোগাযোগ করুন।',
    },
    offlineMessageEn: {
      type: String,
      default: 'Our support representatives are currently offline. Please leave your message and we will respond shortly, or reach us directly on WhatsApp.',
    },
    fallbackMessageBn: {
      type: String,
      default: 'দুঃখিত, আমি আপনার প্রশ্নটি সঠিকভাবে বুঝতে পারিনি। নিচে দেওয়া বাটনগুলো থেকে বেছে নিন অথবা আমাদের প্রতিনিধির সাথে সরাসরি কথা বলুন।',
    },
    fallbackMessageEn: {
      type: String,
      default: "Sorry, I couldn't understand your question. Please choose from the topics below or connect with a support representative.",
    },
    whatsappNumber: {
      type: String,
      default: '+8801791819719',
    },
    whatsappUrl: {
      type: String,
      default: 'https://wa.me/8801791819719',
    },
    retentionDays: {
      type: Number,
      default: 90,
    },
    lastAdminActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ChatSettings', chatSettingsSchema);
