const express = require('express');
const router = express.Router();
const { getAddresses, addAddress, removeAddress } = require('../controllers/address.controller');
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');

router.use(authenticate);
router.use(authorise('customer'));

router.get('/', getAddresses);
router.post('/', addAddress);
router.delete('/:addressId', removeAddress);

module.exports = router;
