const mongoose = require('mongoose');

// 1. Supplier Model
const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: '' },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
    totalPurchased: { type: Number, default: 0 }, // in poisha
    totalPaid: { type: Number, default: 0 }, // in poisha
    balanceDue: { type: Number, default: 0 }, // in poisha
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

// 2. Purchase Model
const purchaseItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant' },
    title: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 }, // in poisha
    totalCost: { type: Number, required: true, min: 0 } // in poisha
  },
  { _id: false }
);

const purchaseSchema = new mongoose.Schema(
  {
    purchaseNumber: { type: String, required: true, unique: true, uppercase: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    purchaseDate: { type: Date, default: Date.now },
    items: [purchaseItemSchema],
    totalAmount: { type: Number, required: true, min: 0 }, // in poisha
    paidAmount: { type: Number, default: 0, min: 0 }, // in poisha
    dueAmount: { type: Number, default: 0, min: 0 }, // in poisha
    paymentAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinancialAccount' },
    status: { type: String, enum: ['received', 'pending', 'cancelled'], default: 'received' },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

// 3. Financial Account Model
const financialAccountSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['cash', 'bank', 'bkash', 'nagad', 'courier_receivable'],
      required: true
    },
    accountNumber: { type: String, default: '', trim: true },
    bankName: { type: String, default: '', trim: true },
    branch: { type: String, default: '', trim: true },
    balance: { type: Number, default: 0 }, // in poisha
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// 4. Double-Entry Journal Entry Model
const journalLineSchema = new mongoose.Schema(
  {
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinancialAccount' },
    accountCategory: {
      type: String,
      enum: ['asset', 'liability', 'equity', 'revenue', 'expense'],
      required: true
    },
    accountName: { type: String, required: true },
    debit: { type: Number, default: 0, min: 0 }, // in poisha
    credit: { type: Number, default: 0, min: 0 } // in poisha
  },
  { _id: false }
);

const journalEntrySchema = new mongoose.Schema(
  {
    entryNumber: { type: String, required: true, unique: true },
    date: { type: Date, default: Date.now },
    referenceType: {
      type: String,
      enum: ['order_sale', 'purchase', 'expense', 'courier_settlement', 'capital', 'withdrawal', 'transfer', 'manual'],
      required: true
    },
    referenceId: { type: String, default: '' },
    description: { type: String, required: true },
    lines: [journalLineSchema],
    totalDebit: { type: Number, required: true }, // in poisha
    totalCredit: { type: Number, required: true }, // in poisha
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

// 5. Expense Category Model
const expenseCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameEn: { type: String, trim: true, default: '' },
    type: { type: String, enum: ['operating', 'marketing', 'salary', 'courier', 'packaging', 'utility', 'rent', 'other'], default: 'operating' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// 6. Expense Model
const expenseSchema = new mongoose.Schema(
  {
    expenseNumber: { type: String, required: true, unique: true },
    date: { type: Date, default: Date.now },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExpenseCategory', required: true },
    categoryName: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 }, // in poisha
    paymentAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinancialAccount', required: true },
    paymentAccountName: { type: String, required: true },
    payee: { type: String, trim: true, default: '' },
    notes: { type: String, default: '' },
    receiptUrl: { type: String, default: '' }
  },
  { timestamps: true }
);

// 7. COD Settlement Model
const codSettlementSchema = new mongoose.Schema(
  {
    settlementNumber: { type: String, required: true, unique: true },
    courierName: { type: String, required: true, default: 'Steadfast' },
    orderIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
    orderNumbers: [{ type: String }],
    totalCollectedAmount: { type: Number, required: true }, // in poisha (customer payable)
    courierCharge: { type: Number, required: true, default: 0 }, // in poisha
    codFee: { type: Number, default: 0 }, // in poisha
    returnCharge: { type: Number, default: 0 }, // in poisha
    netSettledAmount: { type: Number, required: true }, // in poisha: collected - (courierCharge + codFee + returnCharge)
    destinationAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinancialAccount', required: true },
    status: { type: String, enum: ['settled', 'disputed', 'pending'], default: 'settled' },
    settlementDate: { type: Date, default: Date.now },
    referenceCode: { type: String, default: '' },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

// 8. Contact Message Model
const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: '' },
    subject: { type: String, default: 'General Inquiry', trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['unread', 'read', 'replied', 'archived'], default: 'unread' },
    replyNotes: { type: String, default: '' }
  },
  { timestamps: true }
);

// 9. Coupon Model
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0 }, // percentage or fixed in poisha
    minimumOrderAmount: { type: Number, default: 0 }, // in poisha
    maxDiscountAmount: { type: Number, default: 0 }, // in poisha (for percentage)
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// 10. Review Model
const reviewSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    isVerifiedPurchase: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// 11. Custom Page / Policy Content Model
const pageContentSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    titleBn: { type: String, required: true },
    titleEn: { type: String, default: '' },
    contentBn: { type: String, required: true },
    contentEn: { type: String, default: '' },
    metaTitle: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const Supplier = mongoose.model('Supplier', supplierSchema);
const Purchase = mongoose.model('Purchase', purchaseSchema);
const FinancialAccount = mongoose.model('FinancialAccount', financialAccountSchema);
const JournalEntry = mongoose.model('JournalEntry', journalEntrySchema);
const ExpenseCategory = mongoose.model('ExpenseCategory', expenseCategorySchema);
const Expense = mongoose.model('Expense', expenseSchema);
const CODSettlement = mongoose.model('CODSettlement', codSettlementSchema);
const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);
const Coupon = mongoose.model('Coupon', couponSchema);
const Review = mongoose.model('Review', reviewSchema);
const PageContent = mongoose.model('PageContent', pageContentSchema);

module.exports = {
  Supplier,
  Purchase,
  FinancialAccount,
  JournalEntry,
  ExpenseCategory,
  Expense,
  CODSettlement,
  ContactMessage,
  Coupon,
  Review,
  PageContent
};
