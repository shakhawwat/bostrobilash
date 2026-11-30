const mongoose = require('mongoose');

const inventoryMovementSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required']
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductVariant',
      default: null
    },
    previousQuantity: {
      type: Number,
      required: [true, 'Previous quantity is required'],
      min: [0, 'Previous quantity cannot be negative']
    },
    adjustmentQuantity: {
      type: Number,
      required: [true, 'Adjustment quantity is required']
    },
    resultingQuantity: {
      type: Number,
      required: [true, 'Resulting quantity is required'],
      min: [0, 'Resulting quantity cannot be negative']
    },
    reason: {
      type: String,
      required: [true, 'Adjustment reason is required'],
      trim: true
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null
    }
  },
  {
    timestamps: true
  }
);

inventoryMovementSchema.index({ productId: 1, createdAt: -1 });
inventoryMovementSchema.index({ variantId: 1, createdAt: -1 });

module.exports = mongoose.model('InventoryMovement', inventoryMovementSchema);
