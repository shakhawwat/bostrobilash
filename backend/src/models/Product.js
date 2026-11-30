const mongoose = require('mongoose');

/**
 * Standard: Monetary values stored in integer poisha (1 BDT = 100 poisha).
 * Note: Fabric quantities (for unstitched / meter / yard) should be measured in fixed precision units
 * (e.g., integer millimeters or centi-units) to prevent floating-point inaccuracies.
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true
    },
    nameEn: {
      type: String,
      trim: true,
      default: ''
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true
    },
    sku: {
      type: String,
      required: [true, 'Product SKU is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category reference is required']
    },
    productType: {
      type: String,
      enum: ['ready-made', 'unstitched', 'custom-made'],
      required: [true, 'Product type is required']
    },
    productTypeEn: {
      type: String,
      trim: true,
      default: ''
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    descriptionEn: {
      type: String,
      trim: true,
      default: ''
    },
    fabricType: {
      type: String,
      trim: true,
      default: ''
    },
    fabricTypeEn: {
      type: String,
      trim: true,
      default: ''
    },
    regularPrice: {
      type: Number,
      required: [true, 'Regular price is required (in poisha)'],
      min: [0, 'Regular price cannot be negative']
    },
    salePrice: {
      type: Number,
      default: null,
      min: [0, 'Sale price cannot be negative'],
      validate: {
        validator: function (val) {
          if (val === null || val === undefined) return true;
          return val <= this.regularPrice;
        },
        message: 'Sale price cannot exceed regular price'
      }
    },
    purchaseCost: {
      type: Number,
      default: 0,
      min: [0, 'Purchase cost cannot be negative']
    },
    sellingUnit: {
      type: String,
      enum: ['piece', 'yard', 'meter'],
      default: 'piece'
    },
    images: {
      type: [String],
      default: []
    },
    customizationEnabled: {
      type: Boolean,
      default: false
    },
    featured: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'archived', 'deleted'],
      default: 'draft'
    },
    deletedAt: {
      type: Date,
      default: null
    },
    seoTitle: {
      type: String,
      trim: true,
      default: ''
    },
    seoDescription: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

productSchema.index({ categoryId: 1, status: 1 });
productSchema.index({ featured: 1, status: 1 });

module.exports = mongoose.model('Product', productSchema);
