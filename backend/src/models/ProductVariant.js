const mongoose = require('mongoose');

const productVariantSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required']
    },
    sku: {
      type: String,
      required: [true, 'Variant SKU is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    size: {
      type: String,
      trim: true,
      default: ''
    },
    sizeEn: {
      type: String,
      trim: true,
      default: ''
    },
    color: {
      type: String,
      trim: true,
      default: ''
    },
    colorEn: {
      type: String,
      trim: true,
      default: ''
    },
    colorCode: {
      type: String,
      trim: true,
      default: ''
    },
    priceOverride: {
      type: Number,
      default: null,
      min: [0, 'Price override cannot be negative']
    },
    stock: {
      type: Number,
      required: [true, 'Stock count is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0
    },
    reservedStock: {
      type: Number,
      required: [true, 'Reserved stock is required'],
      min: [0, 'Reserved stock cannot be negative'],
      default: 0,
      validate: {
        validator: function (val) {
          if (val === undefined || val === null) return true;
          return val <= this.stock;
        },
        message: 'Reserved stock cannot exceed total stock'
      }
    },
    isActive: {
      type: Boolean,
      default: true
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

productVariantSchema.index({ productId: 1, isActive: 1 });

module.exports = mongoose.model('ProductVariant', productVariantSchema);
