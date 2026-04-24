const express = require('express');
const router = express.Router();
const {
  initiateOrder,
  verifyPayment,
  createCODOrder,
  getOrderById,
  getOrderHistory,
  checkDietarySafety,
} = require('../controllers/order.controller');
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');

// All order routes require customer role
router.use(authenticate);
router.use(authorise('customer'));

router.post('/initiate', initiateOrder);
router.post('/dietary-check', checkDietarySafety);
router.post('/verify-payment', verifyPayment);
router.post('/cod', createCODOrder);
router.get('/history', getOrderHistory);
router.get('/:orderId', getOrderById);

module.exports = router;
