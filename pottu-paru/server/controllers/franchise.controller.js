const { db } = require('../config/firebase');

// Helper: get franchise doc for current user
const getFranchiseDoc = async (uid) => {
  const snap = await db.collection('franchises').where('ownerId', '==', uid).limit(1).get();
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
};

// GET /api/franchise/dashboard
exports.getDashboardStats = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const city = franchise.cityName;

    // Parallel queries
    const [restSnap, agentSnap, ordersSnap] = await Promise.all([
      db.collection('restaurants').where('city', '==', city).get(),
      db.collection('users').where('role', '==', 'agent').where('city', '==', city).get(),
      db.collection('orders').where('city', '==', city).orderBy('createdAt', 'desc').limit(50).get(),
    ]);

    const orders = ordersSnap.docs.map(d => d.data());
    const today  = new Date().toDateString();
    const todayOrders  = orders.filter(o => new Date(o.createdAt?.toDate?.() || o.createdAt).toDateString() === today);
    const todayRevenue = todayOrders.reduce((s, o) => s + (o.total || 0), 0);
    const pendingRests = restSnap.docs.filter(d => d.data().status === 'pending').length;

    res.json({
      franchise,
      stats: {
        totalRestaurants: restSnap.size,
        pendingRestaurants: pendingRests,
        totalAgents: agentSnap.size,
        todayOrders: todayOrders.length,
        todayRevenue,
        totalOrders: orders.length,
      },
      recentOrders: orders.slice(0, 10),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/franchise/restaurants
exports.getCityRestaurants = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const snap = await db.collection('restaurants').where('city', '==', franchise.cityName).get();
    const restaurants = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ restaurants });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/franchise/restaurants/:id/approve
exports.approveRestaurant = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const { status } = req.body; // 'active' | 'rejected' | 'suspended'
    if (!['active', 'rejected', 'suspended'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const restaurantRef = db.collection('restaurants').doc(req.params.id);
    const restaurantSnap = await restaurantRef.get();
    if (!restaurantSnap.exists) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    if (restaurantSnap.data().city !== franchise.cityName) {
      return res.status(403).json({ message: 'Restaurant is outside your franchise city' });
    }

    await restaurantRef.update({ status, updatedAt: new Date() });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/franchise/agents
exports.getCityAgents = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const snap = await db.collection('users')
      .where('role', '==', 'agent')
      .where('city', '==', franchise.cityName)
      .get();
    const agents = snap.docs.map(d => ({ id: d.id, name: d.data().name, email: d.data().email, status: d.data().status, phone: d.data().phone }));
    res.json({ agents });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/franchise/orders
exports.getCityOrders = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const snap = await db.collection('orders')
      .where('city', '==', franchise.cityName)
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get();
    const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/franchise/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const snap = await db.collection('orders')
      .where('city', '==', franchise.cityName)
      .orderBy('createdAt', 'desc')
      .limit(500)
      .get();

    const orders = snap.docs.map(d => d.data());

    // Revenue by day (last 7 days)
    const dailyMap = {};
    orders.forEach(o => {
      const d = new Date(o.createdAt?.toDate?.() || o.createdAt).toLocaleDateString('en-IN');
      dailyMap[d] = (dailyMap[d] || 0) + (o.total || 0);
    });

    // Top restaurants by order count
    const restMap = {};
    orders.forEach(o => {
      if (o.restaurantName) restMap[o.restaurantName] = (restMap[o.restaurantName] || 0) + 1;
    });
    const topRestaurants = Object.entries(restMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    res.json({
      dailyRevenue: Object.entries(dailyMap).map(([date, revenue]) => ({ date, revenue })),
      topRestaurants,
      totalRevenue: orders.reduce((s, o) => s + (o.total || 0), 0),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/franchise/earnings
exports.getEarnings = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const snap = await db.collection('orders')
      .where('city', '==', franchise.cityName)
      .where('status', '==', 'delivered')
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get();

    const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const rate   = (franchise.commissionRate || 5) / 100;
    const earnings = orders.map(o => ({
      orderId: o.id,
      restaurantName: o.restaurantName,
      orderTotal: o.total || 0,
      commission: (o.total || 0) * rate,
      date: o.createdAt,
    }));
    const totalEarnings = earnings.reduce((s, e) => s + e.commission, 0);

    res.json({ earnings, totalEarnings, commissionRate: franchise.commissionRate, bankDetails: franchise.bankDetails });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/franchise/profile
exports.updateProfile = async (req, res) => {
  try {
    const franchise = await getFranchiseDoc(req.user.uid);
    if (!franchise) return res.status(404).json({ message: 'Franchise not found' });

    const allowed = ['ownerName', 'bankDetails', 'zones', 'phone'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    update.updatedAt = new Date();

    await db.collection('franchises').doc(franchise.id).update(update);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
