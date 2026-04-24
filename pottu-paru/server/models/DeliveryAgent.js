const mongoose = require('mongoose');

const deliveryAgentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    unique: true,
  },
  vehicleType: {
    type: String,
    enum: {
      values: ['bike', 'cycle', 'foot'],
      message: '{VALUE} is not a valid vehicle type',
    },
    required: [true, 'Vehicle type is required'],
  },
  currentLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0],
    },
  },
  isAvailable: {
    type: Boolean,
    default: true,
  },
  totalDeliveries: {
    type: Number,
    default: 0,
    min: 0,
  },
  totalEarnings: {
    type: Number,
    default: 0,
    min: 0,
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// 2dsphere index for finding nearby available agents
deliveryAgentSchema.index({ currentLocation: '2dsphere' });
deliveryAgentSchema.index({ isAvailable: 1 });

module.exports = mongoose.model('DeliveryAgent', deliveryAgentSchema);
