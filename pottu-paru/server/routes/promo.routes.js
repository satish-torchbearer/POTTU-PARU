const express = require('express');
const router = express.Router();
const { validatePromo } = require('../controllers/promo.controller');
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');

// Require customer role
router.use(authenticate);
router.use(authorise('customer'));

router.post('/validate', validatePromo);

module.exports = router;
