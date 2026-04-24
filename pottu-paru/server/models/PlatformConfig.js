const mongoose = require('mongoose');

const platformConfigSchema = new mongoose.Schema({
  singletonKey: {
    type: String,
    default: 'GLOBAL_CONFIG',
    unique: true,
  },
  earnRate: {
    type: Number,
    default: 0.1, // 1 coin per 10 rupees
  },
  burnRate: {
    type: Number,
    default: 0.5, // 1 coin = 0.50 rupees
  },
  maxRedemptionCap: {
    type: Number,
    default: 20, // Max 20% of order value can be paid in coins
  },
  defaultCommissionRate: {
    type: Number,
    default: 15, // 15% commission default
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('PlatformConfig', platformConfigSchema);
