const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner ID is required'],
  },
  name: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true,
    maxlength: [150, 'Name cannot exceed 150 characters'],
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  cuisineTypes: [{
    type: String,
    trim: true,
  }],
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      default: [0, 0],
    },
  },
  coverImage: {
    type: String,
    default: '',
  },
  kitchenCamUrl: {
    type: String,
    default: '',
  },
  isLive: {
    type: Boolean,
    default: false,
  },
  chefProfile: {
    name: { type: String, default: '' },
    bio: { type: String, default: '' },
    photo: { type: String, default: '' },
    signatureDish: { type: String, default: '' },
  },
  carbonScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  hasGreenBadge: {
    type: Boolean,
    default: false,
  },
  isApproved: {
    type: Boolean,
    default: false,
  },
  isOpen: {
    type: Boolean,
    default: false,
  },
  openingHours: {
    open: { type: String, default: '09:00' },
    close: { type: String, default: '22:00' },
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  totalRatings: {
    type: Number,
    default: 0,
  },
  commissionRate: {
    type: Number,
    default: 15, // percentage
    min: 0,
    max: 50,
  },
  estimatedDeliveryTime: {
    type: Number,
    default: 30, // minutes
    min: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// 2dsphere index for location-based queries (nearby restaurants)
restaurantSchema.index({ location: '2dsphere' });
restaurantSchema.index({ ownerId: 1 });
restaurantSchema.index({ isApproved: 1, isOpen: 1 });

module.exports = mongoose.model('Restaurant', restaurantSchema);
