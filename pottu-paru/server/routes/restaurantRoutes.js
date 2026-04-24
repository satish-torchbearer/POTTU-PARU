const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');
const {
  getDashboard, getOrders, updateOrderStatus,
  getMenu, createMenuItem, updateMenuItem, deleteMenuItem, toggleItemAvailability,
  updateKitchenCam, updateChefProfile,
  getMealPlans, createMealPlan, updateMealPlan, toggleMealPlan,
  getAnalytics, exportAnalyticsCSV, updateSettings
} = require('../controllers/restaurantOwner.controller');

// All restaurant routes require authentication + restaurant role
router.use(authenticate, authorise('restaurant'));

router.get('/dashboard', getDashboard);

router.get('/orders', getOrders);
router.patch('/orders/:id/status', updateOrderStatus);

router.get('/menu', getMenu);
router.post('/menu/items', createMenuItem);
router.put('/menu/items/:id', updateMenuItem);
router.delete('/menu/items/:id', deleteMenuItem);
router.patch('/menu/items/:id/availability', toggleItemAvailability);

router.patch('/kitchen-cam', updateKitchenCam);
router.patch('/chef-profile', updateChefProfile);

router.get('/meal-plans', getMealPlans);
router.post('/meal-plans', createMealPlan);
router.put('/meal-plans/:id', updateMealPlan);
router.patch('/meal-plans/:id/toggle', toggleMealPlan);

router.get('/analytics', getAnalytics);
router.get('/analytics/export', exportAnalyticsCSV);

router.patch('/settings', updateSettings);

module.exports = router;
