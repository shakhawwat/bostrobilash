const mongoose = require('mongoose');

const deliveryZoneSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Delivery zone name is required'],
      trim: true
    },
    code: {
      type: String,
      required: [true, 'Delivery zone code is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    deliveryCharge: {
      type: Number,
      required: [true, 'Delivery charge is required (in poisha)'],
      min: [0, 'Delivery charge cannot be negative']
    },
    estimatedDelivery: {
      type: String,
      trim: true,
      default: ''
    },
    coveredAreas: {
      type: String,
      trim: true,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

deliveryZoneSchema.index({ isActive: 1 });

module.exports = mongoose.model('DeliveryZone', deliveryZoneSchema);
