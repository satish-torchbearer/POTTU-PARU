const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const PromoCode = require('../models/PromoCode');
const PlatformConfig = require('../models/PlatformConfig');
const Transaction = require('../models/Transaction');
const Razorpay = require('razorpay');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_dummy_key',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_dummy_secret',
});

// Helper for config
const getConfig = async () => {
  let config = await PlatformConfig.findOne({ singletonKey: 'GLOBAL_CONFIG' });
  if (!config) {
    config = await PlatformConfig.create({});
  }
  return config;
};

// 1. Dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      todaysOrders, allOrders, users, restaurants, agents, config, pendingApprovals, openDisputes
    ] = await Promise.all([
      Order.find({ createdAt: { $gte: today } }),
      Order.find({ createdAt: { $gte: new Date(new Date().setDate(today.getDate() - 30)) } }),
      User.countDocuments({ role: 'customer' }),
      Restaurant.countDocuments({ isApproved: true }),
      User.countDocuments({ role: 'agent', isActive: true }),
      getConfig(),
      Restaurant.countDocuments({ isApproved: false }),
      // Let's assume an order with status 'disputed' or a note about dispute. Since we didn't add 'disputed' to the enum, let's just count cancelled for now as placeholder for disputes if schema doesn't have it, or query for a dispute field if added later. We'll use 0.
      0 
    ]);

    const todaysGmv = todaysOrders.reduce((acc, o) => acc + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);
    const totalCoins = await User.aggregate([{ $match: { role: 'customer' } }, { $group: { _id: null, total: { $sum: "$loyaltyCoins" } } }]);

    const stats = {
      todaysOrders: todaysOrders.length,
      todaysGmv,
      totalCustomers: users,
      totalRestaurants: restaurants,
      totalAgents: agents,
      totalCoins: totalCoins[0]?.total || 0,
      pendingApprovals,
      openDisputes
    };

    // Chart Data
    const gmvData = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setHours(0,0,0,0);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(d.getDate() + 1);
      
      const dayOrders = allOrders.filter(o => o.createdAt >= d && o.createdAt < nextD && o.status !== 'cancelled');
      gmvData.push({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        gmv: dayOrders.reduce((acc, o) => acc + o.totalAmount, 0)
      });
    }

    const statusCounts = { pending: 0, confirmed: 0, preparing: 0, 'picked-up': 0, delivered: 0, cancelled: 0 };
    allOrders.forEach(o => { if (statusCounts[o.status] !== undefined) statusCounts[o.status]++; });
    const ordersByStatus = Object.keys(statusCounts).map(k => ({ name: k, value: statusCounts[k] }));

    // Mock registrations for chart (in a real app, query Users by createdAt)
    const registrations = [
      { name: 'Week 1', customers: 40, restaurants: 2, agents: 5 },
      { name: 'Week 2', customers: 30, restaurants: 1, agents: 2 },
      { name: 'Week 3', customers: 50, restaurants: 3, agents: 8 },
      { name: 'Week 4', customers: 70, restaurants: 4, agents: 10 },
    ];

    res.json({ success: true, data: { stats, charts: { gmvData, ordersByStatus, registrations } } });
  } catch (error) {
    next(error);
  }
};

// 2. Restaurants
exports.getRestaurants = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 15 } = req.query;
    const query = {};
    if (status === 'pending') query.isApproved = false;
    else if (status === 'active') { query.isApproved = true; query.isActive = { $ne: false }; }
    else if (status === 'suspended') { query.isActive = false; }
    
    if (search) query.name = new RegExp(search, 'i');

    const restaurants = await Restaurant.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('ownerId', 'name email phone');

    res.json({ success: true, data: restaurants });
  } catch (error) {
    next(error);
  }
};

exports.getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate('ownerId', 'name email phone');
    if (!restaurant) return res.status(404).json({ success: false, message: 'Not found' });
    
    const orders = await Order.find({ restaurantId: restaurant._id });
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((acc, o) => acc + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);
    const commissionPaid = (totalRevenue * (restaurant.commissionRate || 15)) / 100;

    res.json({ success: true, data: { ...restaurant.toObject(), stats: { totalOrders, totalRevenue, commissionPaid } } });
  } catch (error) {
    next(error);
  }
};

exports.approveRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { isApproved: true, isActive: true }, { new: true });
    // Emit via socket to let owner know
    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('admin:activity_feed', { type: 'approval', message: `🔵 Restaurant Approved — ${restaurant.name}`, timestamp: new Date() });
    }
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

exports.suspendRestaurant = async (req, res, next) => {
  try {
    // In our schema we don't have isActive on restaurant explicitly, but we have isApproved and isOpen.
    // Let's just set isApproved to false or add an isActive field virtually. Let's set isApproved to false and isOpen to false.
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { isApproved: false, isOpen: false }, { new: true });
    const io = req.app.get('io');
    if (io) io.to('admin').emit('admin:activity_feed', { type: 'suspension', message: `🔴 Restaurant Suspended — ${restaurant.name}`, timestamp: new Date() });
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

exports.setCommission = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { commissionRate: req.body.commissionRate }, { new: true });
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

exports.toggleGreenBadge = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { hasGreenBadge: req.body.award }, { new: true });
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

// 3. Users
exports.getUsers = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = { role: 'customer' };
    if (status === 'active') query.isActive = true;
    if (status === 'banned') query.isActive = false;
    if (search) {
      query.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }, { phone: new RegExp(search, 'i') }];
    }
    
    const users = await User.find(query).skip((page - 1) * limit).limit(parseInt(limit));
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

exports.banUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.unbanUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: true }, { new: true });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.awardCoins = async (req, res, next) => {
  try {
    const { amount, reason } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { $inc: { loyaltyCoins: amount } }, { new: true });
    
    await Transaction.create({
      userId: user._id,
      type: 'bonus',
      amount,
      description: reason || 'Admin Bonus'
    });

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// 4. Agents
exports.getAgents = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = { role: 'agent' };
    if (search) {
      query.$or = [{ name: new RegExp(search, 'i') }, { phone: new RegExp(search, 'i') }];
    }
    const agents = await User.find(query).skip((page - 1) * limit).limit(parseInt(limit));
    res.json({ success: true, data: agents });
  } catch (error) {
    next(error);
  }
};

// 5. Orders & Disputes
exports.getOrders = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    
    // Simplistic search by ID if valid MongoID
    if (search && search.length === 24) query._id = search;

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('userId', 'name')
      .populate('restaurantId', 'name')
      .populate('agentId', 'name');

    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('userId', 'name email phone')
      .populate('restaurantId', 'name address')
      .populate('agentId', 'name phone vehicle');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

exports.issueRefund = async (req, res, next) => {
  try {
    const { amount, reason } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.paymentStatus === 'refunded') {
      return res.status(400).json({ success: false, message: 'Already refunded' });
    }

    if (order.paymentMethod === 'online' && order.paymentDetails?.razorpayPaymentId) {
      // Call Razorpay Refund API
      await razorpay.payments.refund(order.paymentDetails.razorpayPaymentId, {
        amount: amount * 100, // in paise
        notes: { reason }
      });
    }

    order.paymentStatus = 'refunded';
    order.status = 'cancelled';
    await order.save();

    const io = req.app.get('io');
    if (io) io.to('admin').emit('admin:activity_feed', { type: 'refund', message: `💸 Refund Issued — Order #${order._id.toString().substring(18).toUpperCase()}`, timestamp: new Date() });

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

exports.forceCompleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: 'delivered' }, { new: true });
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// 6. Commissions
exports.getCommissions = async (req, res, next) => {
  try {
    const config = await getConfig();
    const restaurants = await Restaurant.find({}, 'name commissionRate isApproved');
    
    // Calc revenue 
    const orders = await Order.find({ status: { $ne: 'cancelled' } });
    const platformRevenue = orders.reduce((acc, o) => {
      const rest = restaurants.find(r => r._id.toString() === o.restaurantId.toString());
      const rate = rest?.commissionRate || config.defaultCommissionRate;
      return acc + ((o.totalAmount * rate) / 100);
    }, 0);

    // This month
    const thisMonthOrders = orders.filter(o => o.createdAt >= new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const monthRevenue = thisMonthOrders.reduce((acc, o) => {
      const rest = restaurants.find(r => r._id.toString() === o.restaurantId.toString());
      const rate = rest?.commissionRate || config.defaultCommissionRate;
      return acc + ((o.totalAmount * rate) / 100);
    }, 0);

    const avgRate = restaurants.length > 0 ? restaurants.reduce((acc, r) => acc + (r.commissionRate || config.defaultCommissionRate), 0) / restaurants.length : config.defaultCommissionRate;

    res.json({ 
      success: true, 
      data: {
        summary: { platformRevenue, monthRevenue, avgRate: avgRate.toFixed(1) },
        defaultRate: config.defaultCommissionRate,
        restaurants
      } 
    });
  } catch (error) {
    next(error);
  }
};

exports.updateDefaultCommission = async (req, res, next) => {
  try {
    const config = await getConfig();
    config.defaultCommissionRate = req.body.rate;
    await config.save();
    res.json({ success: true, data: config });
  } catch (error) {
    next(error);
  }
};

// 7. Promos
exports.getPromos = async (req, res, next) => {
  try {
    const promos = await PromoCode.find();
    res.json({ success: true, data: promos });
  } catch (error) {
    next(error);
  }
};

exports.createPromo = async (req, res, next) => {
  try {
    const promo = await PromoCode.create({ ...req.body, code: req.body.code.toUpperCase() });
    res.status(201).json({ success: true, data: promo });
  } catch (error) {
    next(error);
  }
};

exports.updatePromo = async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.code) data.code = data.code.toUpperCase();
    const promo = await PromoCode.findByIdAndUpdate(req.params.id, data, { new: true });
    res.json({ success: true, data: promo });
  } catch (error) {
    next(error);
  }
};

exports.deletePromo = async (req, res, next) => {
  try {
    await PromoCode.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    next(error);
  }
};

// 8. Coins
exports.getCoinsConfig = async (req, res, next) => {
  try {
    const config = await getConfig();
    const stats = await User.aggregate([{ $match: { role: 'customer' } }, { $group: { _id: null, total: { $sum: "$loyaltyCoins" } } }]);
    const totalCirculation = stats[0]?.total || 0;
    res.json({ success: true, data: { config, totalCirculation } });
  } catch (error) {
    next(error);
  }
};

exports.updateCoinsConfig = async (req, res, next) => {
  try {
    const config = await getConfig();
    if (req.body.earnRate !== undefined) config.earnRate = req.body.earnRate;
    if (req.body.burnRate !== undefined) config.burnRate = req.body.burnRate;
    if (req.body.maxRedemptionCap !== undefined) config.maxRedemptionCap = req.body.maxRedemptionCap;
    await config.save();
    res.json({ success: true, data: config });
  } catch (error) {
    next(error);
  }
};

exports.createCampaign = async (req, res, next) => {
  try {
    const { name, amount, userIds } = req.body;
    let targetUsers = [];
    
    if (userIds && userIds.length > 0) {
      targetUsers = await User.find({ _id: { $in: userIds }, role: 'customer' });
    } else {
      targetUsers = await User.find({ role: 'customer', isActive: true });
    }

    const updates = targetUsers.map(user => 
      User.findByIdAndUpdate(user._id, { $inc: { loyaltyCoins: amount } })
    );
    await Promise.all(updates);

    const transactions = targetUsers.map(user => ({
      userId: user._id,
      type: 'bonus',
      amount,
      description: `Campaign: ${name}`
    }));
    await Transaction.insertMany(transactions);

    res.json({ success: true, message: `Awarded ${amount} coins to ${targetUsers.length} users` });
  } catch (error) {
    next(error);
  }
};

exports.getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const transactions = await Transaction.find()
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('userId', 'name email');
    res.json({ success: true, data: transactions });
  } catch (error) {
    next(error);
  }
};

// 9. AI Tag Review
const MenuItem = require('../models/MenuItem');

exports.getFlaggedMenuItems = async (req, res, next) => {
  try {
    const items = await MenuItem.find({ aiTagReviewNeeded: true })
      .populate('restaurantId', 'name');
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

exports.resolveMenuTagReview = async (req, res, next) => {
  try {
    const { action, newTags } = req.body; // action: 'approve_suggested', 'ignore'
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    
    if (action === 'approve_suggested' && newTags) {
      item.dietaryTags = newTags;
    }
    
    item.aiTagReviewNeeded = false;
    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};
