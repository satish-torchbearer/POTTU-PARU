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

    const agent = await User.findById(req.user.userId);

    res.json({
      success: true,
      data: {
        todaysDeliveries: orders.length,
        todaysEarnings,
        averageRating: agent.averageRating || 4.8,
        isAvailable: agent.isAvailable,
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
    const user = await User.findByIdAndUpdate(
      req.user.userId, 
      { 'agentProfile.vehicleType': vehicleType, 'agentProfile.upiId': upiId, 'agentProfile.photoUrl': photoUrl },
      { new: true }
    );
    res.json({ success: true, data: user });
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

    const user = await User.findByIdAndUpdate(req.user.userId, { isAvailable }, { new: true });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};
