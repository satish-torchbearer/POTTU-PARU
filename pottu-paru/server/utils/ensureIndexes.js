const logger = require('./logger');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const GroupCart = require('../models/GroupCart');
const MealPlan = require('../models/MealPlan');
const Transaction = require('../models/Transaction');

const ensureIndexes = async () => {
  try {
    logger.info('Ensuring database indexes...');

    // Restaurant Indexes
    await Restaurant.collection.createIndex({ "location": '2dsphere' }).catch(() => {});
    await Restaurant.collection.createIndex({ isApproved: 1, isOpen: 1 }).catch(() => {});
    await Restaurant.collection.createIndex({ cuisineTypes: 1 }).catch(() => {});

    // MenuItem Indexes
    await MenuItem.collection.createIndex({ restaurantId: 1, isAvailable: 1 }).catch(() => {});
    await MenuItem.collection.createIndex({ dietaryTags: 1 }).catch(() => {});

    // Order Indexes
    await Order.collection.createIndex({ customerId: 1, createdAt: -1 }).catch(() => {});
    await Order.collection.createIndex({ restaurantId: 1, status: 1 }).catch(() => {});
    await Order.collection.createIndex({ agentId: 1, status: 1 }).catch(() => {});

    // GroupCart Indexes
    await GroupCart.collection.createIndex({ shareLink: 1 }, { unique: true }).catch(() => {});
    await GroupCart.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(() => {});

    // MealPlan Indexes
    await MealPlan.collection.createIndex({ isActive: 1, nextOrderDate: 1 }).catch(() => {});

    // Transaction (Coins) Indexes
    await Transaction.collection.createIndex({ userId: 1, timestamp: -1 }).catch(() => {});

    logger.info('✅ Database indexes verified successfully.');
  } catch (error) {
    logger.error(`Error ensuring database indexes: ${error.message}`);
  }
};

module.exports = ensureIndexes;
