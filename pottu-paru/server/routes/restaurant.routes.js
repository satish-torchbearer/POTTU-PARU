const express = require('express');
const router = express.Router();
const {
  getRestaurants,
  getFeaturedRestaurants,
  getRestaurantById,
  getRestaurantMenu,
} = require('../controllers/restaurant.controller');

// All routes are PUBLIC — no auth required

// GET /api/restaurants/featured — must be before /:id
router.get('/featured', getFeaturedRestaurants);

// GET /api/restaurants
router.get('/', getRestaurants);

// GET /api/restaurants/:id
router.get('/:id', getRestaurantById);

// GET /api/restaurants/:id/menu
router.get('/:id/menu', getRestaurantMenu);

module.exports = router;
