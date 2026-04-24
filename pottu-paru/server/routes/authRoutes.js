const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const {
  register,
  login,
  logout,
  getMe,
  refreshAccessToken,
} = require('../controllers/authController');

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.post('/refresh-token', refreshAccessToken);

// Protected routes
router.get('/me', authenticate, getMe);

module.exports = router;
