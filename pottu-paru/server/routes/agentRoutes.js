const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');
const {
  getDashboardStats,
  getAvailableOrders,
  getActiveOrder,
  getHistory,
  getEarnings,
  updateProfile,
  toggleAvailability
} = require('../controllers/agent.controller');

// All agent routes require authentication + agent role
router.use(authenticate, authorise('agent'));

router.get('/dashboard', getDashboardStats);
router.get('/available-orders', getAvailableOrders);
router.get('/active-order', getActiveOrder);
router.get('/history', getHistory);
router.get('/earnings', getEarnings);
router.patch('/profile', updateProfile);
router.patch('/availability', toggleAvailability);

module.exports = router;
