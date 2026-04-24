const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');

/**
 * @desc    Get all restaurants (filtered, sorted, paginated)
 * @route   GET /api/restaurants
 * @access  Public
 */
const getRestaurants = async (req, res, next) => {
  try {
    const {
      cuisine,
      rating,
      isOpen,
      search,
      sortBy,
      page = 1,
      limit = 6,
    } = req.query;

    // Build filter query
    const filter = { isApproved: true };

    if (cuisine && cuisine !== 'All') {
      filter.cuisineTypes = { $in: [cuisine] };
    }

    if (rating) {
      filter.rating = { $gte: parseFloat(rating) };
    }

    if (isOpen === 'true') {
      filter.isOpen = true;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { cuisineTypes: { $regex: search, $options: 'i' } },
      ];
    }

    // Build sort
    let sort = {};
    switch (sortBy) {
      case 'rating':
        sort = { rating: -1 };
        break;
      case 'deliveryTime':
        sort = { estimatedDeliveryTime: 1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      default:
        sort = { rating: -1, createdAt: -1 };
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [restaurants, total] = await Promise.all([
      Restaurant.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .select('-kitchenCamUrl -commissionRate -__v'),
      Restaurant.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: restaurants.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      hasMore: skip + restaurants.length < total,
      data: restaurants,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get featured restaurants (top 6 by rating)
 * @route   GET /api/restaurants/featured
 * @access  Public
 */
const getFeaturedRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find({ isApproved: true })
      .sort({ rating: -1 })
      .limit(6)
      .select('-kitchenCamUrl -commissionRate -__v');

    res.json({
      success: true,
      count: restaurants.length,
      data: restaurants,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single restaurant by ID
 * @route   GET /api/restaurants/:id
 * @access  Public
 */
const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({
      _id: req.params.id,
      isApproved: true,
    }).select('-commissionRate -__v');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found.',
      });
    }

    res.json({
      success: true,
      data: restaurant,
    });
  } catch (error) {
    next(error);
  }
};

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * @desc    Get menu items for a restaurant
 * @route   GET /api/restaurants/:id/menu
 * @access  Public
 */
const getRestaurantMenu = async (req, res, next) => {
  try {
    const { dietaryFilter } = req.query;
    
    // Build filter
    const filter = {
      restaurantId: req.params.id,
      isAvailable: true,
    };

    let menuItems = await MenuItem.find(filter).select('-__v');

    let userDietaryProfile = [];
    if (dietaryFilter === 'true' && req.cookies && req.cookies.accessToken) {
      try {
        const decoded = jwt.verify(req.cookies.accessToken, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('dietaryProfile');
        if (user && user.dietaryProfile) {
          userDietaryProfile = user.dietaryProfile;
        }
      } catch (err) {
        // ignore invalid token
      }
    }

    // Process dietary compatibility
    const processedMenu = menuItems.map(item => {
      const obj = item.toObject();
      if (userDietaryProfile.length > 0) {
        const conflicts = [];
        const tags = obj.dietaryTags || [];
        
        userDietaryProfile.forEach(diet => {
          // simple mappings
          if (diet === 'diabetic' && !tags.includes('diabetic-safe')) conflicts.push('diabetic');
          if (diet === 'keto' && !tags.includes('keto')) conflicts.push('keto');
          if (diet === 'jain' && !tags.includes('jain')) conflicts.push('jain');
          if (diet === 'gluten-free' && !tags.includes('gluten-free')) conflicts.push('gluten-free');
          if (diet === 'dairy-free' && !tags.includes('dairy-free')) conflicts.push('dairy-free');
          if (diet === 'vegan' && !tags.includes('vegan')) conflicts.push('vegan');
          if (diet === 'low-sodium' && !tags.includes('low-sodium')) conflicts.push('low-sodium');
          if (diet === 'nut-allergy' && tags.includes('contains-nuts')) conflicts.push('nut-allergy');
          if (diet === 'avoid-spicy' && tags.includes('spicy')) conflicts.push('avoid-spicy');
        });

        obj.isSafeForCustomer = conflicts.length === 0;
        obj.conflictingRestrictions = conflicts;
      }
      return obj;
    });

    // Group by category
    const groupedMenu = processedMenu.reduce((acc, item) => {
      const category = item.category || 'Other';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(item);
      return acc;
    }, {});

    // Convert object to array format for easier frontend rendering
    const menuByCategory = Object.keys(groupedMenu).map(category => ({
      category,
      items: groupedMenu[category]
    }));

    res.json({
      success: true,
      data: menuByCategory,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getRestaurants, getFeaturedRestaurants, getRestaurantById, getRestaurantMenu };
