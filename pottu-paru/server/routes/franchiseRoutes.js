const express = require('express');
const router  = express.Router();
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');
const ctrl = require('../controllers/franchise.controller');

router.use(authenticate, authorise('franchise'));

router.get('/dashboard',             ctrl.getDashboardStats);
router.get('/restaurants',           ctrl.getCityRestaurants);
router.patch('/restaurants/:id/approve', ctrl.approveRestaurant);
router.get('/agents',                ctrl.getCityAgents);
router.get('/orders',                ctrl.getCityOrders);
router.get('/analytics',             ctrl.getAnalytics);
router.get('/earnings',              ctrl.getEarnings);
router.patch('/profile',             ctrl.updateProfile);

module.exports = router;
