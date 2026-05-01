const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const MealPlan = require('../models/MealPlan');
const { Parser } = require('json2csv');

// Middleware helper to ensure restaurant exists for the owner
// Auto-creates a blank restaurant if the user has restaurant role but no restaurant yet
const getRestaurant = async (userId) => {
  let restaurant = await Restaurant.findOne({ ownerId: userId });
  if (!restaurant) {
    // Auto-create a blank restaurant for this owner
    restaurant = await Restaurant.create({
      ownerId: userId,
      name: 'My Restaurant',
      description: 'Update your restaurant details to get started.',
      cuisineTypes: [],
      address: { street: 'Update address', city: 'Update', state: 'Update', pincode: '000000' },
      location: { type: 'Point', coordinates: [0, 0] },
      isApproved: false,
      isOpen: false,
    });
  }
  return restaurant;
};

exports.getDashboard = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [todaysOrders, pendingOrders, last7DaysOrders, allMenu] = await Promise.all([
      Order.find({ restaurantId: restaurant._id, createdAt: { $gte: today } }),
      Order.find({ restaurantId: restaurant._id, status: 'pending' }).sort({ createdAt: -1 }),
      Order.find({ restaurantId: restaurant._id, createdAt: { $gte: new Date(new Date().setDate(today.getDate() - 7)) } }),
      MenuItem.find({ restaurantId: restaurant._id })
    ]);

    const todaysRevenue = todaysOrders.reduce((acc, order) => acc + (order.status !== 'cancelled' ? order.totalAmount : 0), 0);
    
    // Last 7 days revenue for chart
    const revenueData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(d.getDate() + 1);
      
      const dayOrders = last7DaysOrders.filter(o => o.createdAt >= d && o.createdAt < nextD && o.status !== 'cancelled');
      revenueData.push({
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        revenue: dayOrders.reduce((acc, o) => acc + o.totalAmount, 0)
      });
    }

    // Top selling items
    const itemSales = {};
    last7DaysOrders.forEach(order => {
      if (order.status !== 'cancelled') {
        order.items.forEach(item => {
          if (!itemSales[item.menuItemId]) itemSales[item.menuItemId] = { count: 0, revenue: 0, name: item.name };
          itemSales[item.menuItemId].count += item.quantity;
          itemSales[item.menuItemId].revenue += item.quantity * item.price;
        });
      }
    });

    const topSelling = Object.entries(itemSales)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(item => {
        const menuMatch = allMenu.find(m => m._id.toString() === item.id);
        return { ...item, isAvailable: menuMatch ? menuMatch.isAvailable : false };
      });

    res.json({
      success: true,
      data: {
        restaurantId: restaurant._id,
        todaysOrders: todaysOrders.length,
        todaysRevenue,
        pendingOrdersCount: pendingOrders.length,
        averageRating: restaurant.rating || 4.5,
        revenueData,
        topSelling,
        recentOrders: pendingOrders.slice(0, 5)
      }
    });
  } catch (error) {
    if (error.message === 'Restaurant not found for this owner') return res.status(404).json({ success: false, message: error.message });
    next(error);
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const { status, page = 1, limit = 20 } = req.query;
    
    const query = { restaurantId: restaurant._id };
    if (status && status !== 'all') {
      query.status = status;
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
      
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const { status, rejectionReason } = req.body;
    
    const order = await Order.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.status = status;
    if (status === 'cancelled' && rejectionReason) {
      // we could save rejectionReason in order.notes if we had that field, for now just cancel
      // potentially refund if paid
    }
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`order:${order._id}`).emit('order:status_update', { orderId: order._id, status, updatedAt: new Date() });
      if (status === 'ready') {
        io.emit('order:available_for_pickup', {
          orderId: order._id, 
          restaurantName: restaurant.name,
          restaurantAddress: restaurant.address,
          restaurantCoords: restaurant.location.coordinates,
          customerAddress: order.deliveryAddress,
          totalAmount: order.totalAmount,
          createdAt: order.createdAt
        });
      }
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

exports.getMenu = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const items = await MenuItem.find({ restaurantId: restaurant._id });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

exports.createMenuItem = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const newItem = new MenuItem({ ...req.body, restaurantId: restaurant._id });
    
    // AI Dietary Validation
    const aiResult = await require('../utils/gemini').validateDietaryTags(newItem.name, newItem.description, newItem.dietaryTags || []);
    if (!aiResult.validated) {
      newItem.aiTagReviewNeeded = true;
      newItem.aiConfidence = aiResult.confidence;
    }
    if (aiResult.suggestedTags && aiResult.suggestedTags.length > 0) {
      newItem.aiSuggestedTags = aiResult.suggestedTags;
    }
    newItem.aiValidatedAt = new Date();

    await newItem.save();
    res.status(201).json({ success: true, data: newItem });
  } catch (error) {
    next(error);
  }
};

exports.updateMenuItem = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    let item = await MenuItem.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    
    const needsValidation = req.body.name || req.body.description || req.body.dietaryTags;
    
    Object.assign(item, req.body);
    
    if (needsValidation) {
      const aiResult = await require('../utils/gemini').validateDietaryTags(item.name, item.description, item.dietaryTags || []);
      if (!aiResult.validated) {
        item.aiTagReviewNeeded = true;
        item.aiConfidence = aiResult.confidence;
      } else {
        item.aiTagReviewNeeded = false;
      }
      item.aiSuggestedTags = aiResult.suggestedTags || [];
      item.aiValidatedAt = new Date();
    }

    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

exports.deleteMenuItem = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const item = await MenuItem.findOneAndDelete({ _id: req.params.id, restaurantId: restaurant._id });
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    res.json({ success: true, message: 'Item deleted' });
  } catch (error) {
    next(error);
  }
};

exports.toggleItemAvailability = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const item = await MenuItem.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    
    item.isAvailable = !item.isAvailable;
    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

exports.updateKitchenCam = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    restaurant.kitchenCamUrl = req.body.kitchenCamUrl;
    restaurant.isLive = req.body.isLive;
    await restaurant.save();
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

exports.updateChefProfile = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    restaurant.chefProfile = { ...restaurant.chefProfile, ...req.body };
    await restaurant.save();
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

exports.getMealPlans = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const plans = await MealPlan.find({ restaurantId: restaurant._id });
    res.json({ success: true, data: plans });
  } catch (error) {
    next(error);
  }
};

exports.createMealPlan = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const plan = new MealPlan({ ...req.body, restaurantId: restaurant._id });
    await plan.save();
    res.status(201).json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.updateMealPlan = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const plan = await MealPlan.findOneAndUpdate(
      { _id: req.params.id, restaurantId: restaurant._id },
      req.body,
      { new: true }
    );
    if (!plan) return res.status(404).json({ success: false, message: 'Meal Plan not found' });
    res.json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.toggleMealPlan = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const plan = await MealPlan.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!plan) return res.status(404).json({ success: false, message: 'Meal Plan not found' });
    
    plan.isActive = !plan.isActive;
    await plan.save();
    res.json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.getAnalytics = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const { startDate, endDate } = req.query;
    
    const query = { restaurantId: restaurant._id };
    if (startDate && endDate) {
      query.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const orders = await Order.find(query);
    
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((acc, o) => acc + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);
    const averageOrderValue = totalOrders > 0 ? (totalRevenue / totalOrders).toFixed(2) : 0;
    const commissionPaid = (totalRevenue * (restaurant.commissionRate || 15)) / 100;
    const netEarnings = totalRevenue - commissionPaid;
    const totalLoyaltyCoinsRedeemed = orders.reduce((acc, o) => acc + (o.coinsRedeemed || 0), 0);

    // Group for charts
    const revenueOverTime = {};
    const ordersByStatus = { pending: 0, confirmed: 0, preparing: 0, ready: 0, 'picked-up': 0, delivered: 0, cancelled: 0 };
    const itemsRevenue = {};
    const peakHours = Array(24).fill(0);

    orders.forEach(order => {
      if (order.status !== 'cancelled') {
        const dateKey = new Date(order.createdAt).toLocaleDateString();
        revenueOverTime[dateKey] = (revenueOverTime[dateKey] || 0) + order.totalAmount;
        
        order.items.forEach(item => {
          itemsRevenue[item.name] = (itemsRevenue[item.name] || 0) + (item.price * item.quantity);
        });

        const hour = new Date(order.createdAt).getHours();
        peakHours[hour]++;
      }
      
      if (ordersByStatus[order.status] !== undefined) {
        ordersByStatus[order.status]++;
      }
    });

    const revenueChart = Object.keys(revenueOverTime).map(date => ({ date, revenue: revenueOverTime[date] }));
    const statusChart = Object.keys(ordersByStatus).map(status => ({ name: status, value: ordersByStatus[status] }));
    const itemsChart = Object.entries(itemsRevenue).sort((a, b) => b[1] - a[1]).slice(0, 10).map(i => ({ name: i[0], revenue: i[1] }));
    const peakHoursChart = peakHours.map((count, hour) => ({ hour: `${hour}:00`, orders: count }));

    res.json({
      success: true,
      data: {
        summary: { totalRevenue, totalOrders, averageOrderValue, commissionPaid, netEarnings, totalLoyaltyCoinsRedeemed },
        charts: { revenueChart, statusChart, itemsChart, peakHoursChart }
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.exportAnalyticsCSV = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const { startDate, endDate } = req.query;
    
    const query = { restaurantId: restaurant._id };
    if (startDate && endDate) {
      query.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const orders = await Order.find(query).sort({ createdAt: -1 });

    const csvData = orders.map(o => ({
      Date: new Date(o.createdAt).toLocaleString(),
      OrderID: o._id.toString(),
      Items: o.items.map(i => `${i.quantity}x ${i.name}`).join(', '),
      Total: o.totalAmount,
      Commission: (o.totalAmount * (restaurant.commissionRate || 15)) / 100,
      Net: o.totalAmount - ((o.totalAmount * (restaurant.commissionRate || 15)) / 100),
      Status: o.status
    }));

    const parser = new Parser();
    const csv = parser.parse(csvData);

    res.header('Content-Type', 'text/csv');
    res.attachment('analytics.csv');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const restaurant = await getRestaurant(req.user.userId);
    const { isOpen, estimatedDeliveryTime, commissionRate } = req.body;
    
    if (isOpen !== undefined) restaurant.isOpen = isOpen;
    if (estimatedDeliveryTime !== undefined) restaurant.estimatedDeliveryTime = estimatedDeliveryTime;
    if (commissionRate !== undefined) restaurant.commissionRate = commissionRate;

    await restaurant.save();
    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};
