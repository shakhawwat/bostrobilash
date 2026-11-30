const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: false, // Optional for custom non-inventory items
      default: null
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductVariant',
      required: false,
      default: null
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      default: ''
    },
    sku: {
      type: String,
      required: true,
      trim: true
    },
    size: {
      type: String,
      default: ''
    },
    color: {
      type: String,
      default: ''
    },
    image: {
      type: String,
      default: ''
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    // Manual Sales & Cost Fields
    isCustomItem: {
      type: Boolean,
      default: false
    },
    isInventoryTracked: {
      type: Boolean,
      default: true
    },
    itemDiscount: {
      type: Number,
      default: 0,
      min: 0
    },
    originalPrice: {
      type: Number,
      default: null
    },
    priceOverridden: {
      type: Boolean,
      default: false
    },
    purchaseCost: {
      type: Number,
      default: null // In poisha; null = cost unknown (profitability marked incomplete)
    },
    description: {
      type: String,
      default: ''
    }
  },
  { _id: false }
);

const paymentRecordSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 1
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'cod', 'bkash', 'nagad', 'bank_transfer', 'other'],
      required: true
    },
    receivingAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinancialAccount',
      default: null
    },
    receivingAccountName: {
      type: String,
      default: ''
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    transactionReference: {
      type: String,
      default: '',
      trim: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    recordedBy: {
      type: String,
      default: 'Admin'
    }
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true
    },
    saleType: {
      type: String,
      enum: ['storefront', 'manual'],
      default: 'storefront'
    },
    salesChannel: {
      type: String,
      enum: [
        'website',
        'facebook',
        'instagram',
        'whatsapp',
        'tiktok',
        'threads',
        'physical_shop',
        'direct_customer',
        'other'
      ],
      default: 'website'
    },
    externalReference: {
      type: String,
      default: '',
      trim: true
    },
    fulfillmentMethod: {
      type: String,
      enum: ['courier', 'local_pickup'],
      default: 'courier'
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true
    },
    customerPhone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true
    },
    customerEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true
    },
    customerType: {
      type: String,
      enum: ['guest', 'regular', 'walk_in', 'vip', 'wholesale'],
      default: 'guest'
    },
    alternativePhone: {
      type: String,
      trim: true,
      default: ''
    },
    deliveryAddress: {
      division: { type: String, default: '', trim: true },
      district: { type: String, default: '', trim: true },
      thana: { type: String, default: '', trim: true },
      fullAddress: { type: String, default: 'Physical Store / Walk-in', trim: true }
    },
    deliveryZone: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'DeliveryZone', default: null },
      name: { type: String, default: 'Standard' },
      code: { type: String, default: 'STANDARD' },
      charge: { type: Number, default: 0 }
    },
    customerNote: {
      type: String,
      default: '',
      trim: true
    },
    items: [orderItemSchema],
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    deliveryCharge: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: 0
    },
    discountType: {
      type: String,
      enum: ['fixed', 'percentage'],
      default: 'fixed'
    },
    discountValue: {
      type: Number,
      default: 0,
      min: 0
    },
    otherCharges: {
      type: Number,
      default: 0,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    outstandingAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    changeAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    payments: [paymentRecordSchema],
    paymentMethod: {
      type: String,
      enum: ['cod', 'cash', 'bkash', 'nagad', 'bank_transfer', 'other'],
      default: 'cod'
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partially_paid', 'paid', 'refunded'],
      default: 'unpaid'
    },
    orderStatus: {
      type: String,
      enum: ['draft', 'pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'],
      default: 'pending'
    },
    stockDeducted: {
      type: Boolean,
      default: false
    },
    financialPosted: {
      type: Boolean,
      default: false
    },
    costProfitIncomplete: {
      type: Boolean,
      default: false
    },
    adminNotes: [
      {
        note: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
        author: { type: String, default: 'Admin' }
      }
    ],
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
      }
    ],
    idempotencyKey: {
      type: String,
      trim: true,
      sparse: true
    },
    memoNumber: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true
    },
    accessToken: {
      type: String,
      sparse: true,
      trim: true
    },
    courier: {
      provider: { type: String, default: '', trim: true },
      consignmentId: { type: String, default: '', trim: true },
      trackingNumber: { type: String, default: '', trim: true },
      trackingUrl: { type: String, default: '', trim: true },
      shippingCost: { type: Number, default: 0, min: 0 },
      deliveryStatus: { type: String, default: '', trim: true }
    }
  },
  {
    timestamps: true
  }
);

orderSchema.index({ customerPhone: 1, orderNumber: 1 });
orderSchema.index({ salesChannel: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
