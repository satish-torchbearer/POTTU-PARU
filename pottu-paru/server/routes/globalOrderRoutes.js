const express = require('express');
const router = express.Router();
const { assignAgent, updateOrderStatus } = require('../controllers/order.controller');
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');

router.use(authenticate);

// Agent assigns themselves to an order
router.patch('/:orderId/assign-agent', authorise('agent'), assignAgent);

// Agent or Restaurant updates order status
router.patch('/:orderId/status', authorise('agent', 'restaurant'), updateOrderStatus);

module.exports = router;
