const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');
const {
  getDashboard,
  getRestaurants, getRestaurantById, approveRestaurant, suspendRestaurant, setCommission, toggleGreenBadge,
  getUsers, banUser, unbanUser, awardCoins,
  getAgents,
  getOrders, getOrderById, issueRefund, forceCompleteOrder,
  getCommissions, updateDefaultCommission,
  getPromos, createPromo, updatePromo, deletePromo,
  getCoinsConfig, updateCoinsConfig, createCampaign, getTransactions,
  getFlaggedMenuItems, resolveMenuTagReview
} = require('../controllers/admin.controller');

// All admin routes require authentication + admin role
router.use(authenticate, authorise('admin'));

// Dashboard
router.get('/dashboard', getDashboard);

// Restaurants
router.get('/restaurants', getRestaurants);
router.get('/restaurants/:id', getRestaurantById);
router.patch('/restaurants/:id/approve', approveRestaurant);
router.patch('/restaurants/:id/suspend', suspendRestaurant);
router.patch('/restaurants/:id/commission', setCommission);
router.patch('/restaurants/:id/green-badge', toggleGreenBadge);

// Users
router.get('/users', getUsers);
router.patch('/users/:id/ban', banUser);
router.patch('/users/:id/unban', unbanUser);
router.patch('/users/:id/award-coins', awardCoins);

// Agents
router.get('/agents', getAgents);
router.patch('/agents/:id/suspend', banUser);
router.patch('/agents/:id/reactivate', unbanUser);

// Orders & Disputes
router.get('/orders', getOrders);
router.get('/orders/:id', getOrderById);
router.post('/orders/:id/refund', issueRefund);
router.patch('/orders/:id/force-complete', forceCompleteOrder);

// Commissions
router.get('/commissions', getCommissions);
router.patch('/commissions/default-rate', updateDefaultCommission);

// Promos
router.get('/promos', getPromos);
router.post('/promos', createPromo);
router.put('/promos/:id', updatePromo);
router.delete('/promos/:id', deletePromo);

// Coins
router.get('/coins/config', getCoinsConfig);
router.patch('/coins/config', updateCoinsConfig);
router.post('/coins/campaign', createCampaign);
router.get('/coins/transactions', getTransactions);

// AI Tag Review
router.get('/menu-items/flagged', getFlaggedMenuItems);
router.patch('/menu-items/:id/resolve-review', resolveMenuTagReview);

module.exports = router;
