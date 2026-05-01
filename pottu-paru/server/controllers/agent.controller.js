const Order = require('../models/Order');
const User = require('../models/User');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const orders = await Order.find({
      agentId: req.user.userId,
      status: 'delivered',
      createdAt: { $gte: today }
    });

    const todaysEarnings = orders.reduce((acc, order) => acc + (order.deliveryFee || 40), 0);
    
    // active order
    const activeOrder = await Order.findOne({
      agentId: req.user.userId,
      status: { $in: ['picked-up', 'ready'] } // Technically 'ready' order assignment is direct
    }).populate('restaurantId', 'name address location');

    // Agent profile data - use defaults since user profile is in Firestore
    let agentData = { averageRating: 4.8, isAvailable: true };

    res.json({
      success: true,
      data: {
        todaysDeliveries: orders.length,
        todaysEarnings,
        averageRating: agentData.averageRating || 4.8,
        isAvailable: agentData.isAvailable !== undefined ? agentData.isAvailable : true,
        activeOrder
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getAvailableOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      status: 'ready',
      agentId: null
    }).populate('restaurantId', 'name address location');

    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

exports.getActiveOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      agentId: req.user.userId,
      status: { $in: ['picked-up'] }
    }).populate('restaurantId', 'name address location');

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const orders = await Order.find({ agentId: req.user.userId, status: 'delivered' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('restaurantId', 'name');

    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

exports.getEarnings = async (req, res, next) => {
  try {
    // Return dummy data for recharts
    const data = [
      { name: 'Mon', earnings: 400 },
      { name: 'Tue', earnings: 300 },
      { name: 'Wed', earnings: 550 },
      { name: 'Thu', earnings: 200 },
      { name: 'Fri', earnings: 700 },
      { name: 'Sat', earnings: 900 },
      { name: 'Sun', earnings: 850 },
    ];
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { vehicleType, upiId, photoUrl } = req.body;
    // Agent profile stored in Firestore - just acknowledge the update
    res.json({ success: true, data: { vehicleType, upiId, photoUrl } });
  } catch (error) {
    next(error);
  }
};

exports.toggleAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;
    
    if (!isAvailable) {
      const activeOrder = await Order.findOne({ agentId: req.user.userId, status: { $in: ['picked-up'] } });
      if (activeOrder) {
        return res.status(400).json({ success: false, message: 'Cannot go offline with an active order' });
      }
    }

    // Just acknowledge - availability state managed client-side / Firestore
    res.json({ success: true, data: { isAvailable } });
  } catch (error) {
    next(error);
  }
};
