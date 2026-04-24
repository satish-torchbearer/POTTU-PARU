const mongoose = require('mongoose');

const promoCodeSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'Promo code is required'],
    unique: true,
    uppercase: true,
    trim: true,
    maxlength: [30, 'Code cannot exceed 30 characters'],
  },
  discountType: {
    type: String,
    enum: {
      values: ['flat', 'percentage'],
      message: '{VALUE} is not a valid discount type',
    },
    required: [true, 'Discount type is required'],
  },
  discountValue: {
    type: Number,
    required: [true, 'Discount value is required'],
    min: [0, 'Discount value cannot be negative'],
  },
  minOrderValue: {
    type: Number,
    default: 0,
    min: 0,
  },
  maxUses: {
    type: Number,
    default: 100,
    min: 1,
  },
  usedCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  validFrom: {
    type: Date,
    required: [true, 'Valid from date is required'],
  },
  validTo: {
    type: Date,
    required: [true, 'Valid to date is required'],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

promoCodeSchema.index({ code: 1 });
promoCodeSchema.index({ isActive: 1, validTo: 1 });

module.exports = mongoose.model('PromoCode', promoCodeSchema);
