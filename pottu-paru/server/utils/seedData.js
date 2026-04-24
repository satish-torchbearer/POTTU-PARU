const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');

// Load env
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');
const PromoCode = require('../models/PromoCode');
const User = require('../models/User');
const MealPlan = require('../models/MealPlan');
const bcrypt = require('bcryptjs');

const seedRestaurants = [
  {
    name: 'Madras Kitchen',
    description: 'Authentic South Indian cuisine with traditional recipes passed down through generations. Fresh dosas, idlis, and filter coffee served with love.',
    cuisineTypes: ['South Indian'],
    address: { street: '12 Marina Beach Rd', city: 'Chennai', state: 'Tamil Nadu', pincode: '600001' },
    location: { type: 'Point', coordinates: [80.2707, 13.0827] },
    coverImage: 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&h=400&fit=crop',
    kitchenCamUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&loop=1',
    isLive: true,
    chefProfile: { name: 'Chef Lakshmi', bio: '20 years of South Indian culinary mastery, specializing in traditional Chettinad recipes.', photo: 'https://picsum.photos/seed/lakshmi/200/200', signatureDish: 'Ghee Roast Dosa' },
    carbonScore: 85,
    hasGreenBadge: true,
    isApproved: true,
    isOpen: true,
    openingHours: { open: '07:00', close: '22:00' },
    rating: 4.5,
    totalRatings: 342,
    commissionRate: 12,
    estimatedDeliveryTime: 25,
  },
  {
    name: 'Punjab Express',
    description: 'Rich North Indian flavors and aromatic biryanis. Butter chicken, dal makhani, and freshly baked naan straight from the tandoor.',
    cuisineTypes: ['North Indian', 'Biryani'],
    address: { street: '45 T Nagar Main Rd', city: 'Chennai', state: 'Tamil Nadu', pincode: '600017' },
    location: { type: 'Point', coordinates: [80.2337, 13.0418] },
    coverImage: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&h=400&fit=crop',
    kitchenCamUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&loop=1',
    isLive: false,
    chefProfile: { name: 'Chef Harpreet', bio: 'Award-winning tandoori specialist from Amritsar. Brings the authentic dhaba taste to Chennai.', photo: 'https://picsum.photos/seed/harpreet/200/200', signatureDish: 'Hyderabadi Biryani' },
    carbonScore: 40,
    hasGreenBadge: false,
    isApproved: true,
    isOpen: true,
    openingHours: { open: '11:00', close: '23:00' },
    rating: 4.2,
    totalRatings: 218,
    commissionRate: 15,
    estimatedDeliveryTime: 35,
  },
  {
    name: 'Dragon Wok',
    description: 'Indo-Chinese street food favorites. Hakka noodles, manchurian, and crispy chilli dishes that pack a punch.',
    cuisineTypes: ['Chinese'],
    address: { street: '78 Anna Nagar 2nd Ave', city: 'Chennai', state: 'Tamil Nadu', pincode: '600040' },
    location: { type: 'Point', coordinates: [80.2101, 13.0850] },
    coverImage: 'https://images.unsplash.com/photo-1569058242567-93de6f36f8eb?w=600&h=400&fit=crop',
    kitchenCamUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&loop=1',
    isLive: true,
    chefProfile: { name: 'Chef Wong', bio: 'Master of wok cooking and fusion flavors. Experience the heat of the dragon wok.', photo: 'https://picsum.photos/seed/wong/200/200', signatureDish: 'Dragon Fire Noodles' },
    carbonScore: 35,
    hasGreenBadge: false,
    isApproved: true,
    isOpen: true,
    openingHours: { open: '11:00', close: '22:30' },
    rating: 4.0,
    totalRatings: 156,
    commissionRate: 15,
    estimatedDeliveryTime: 30,
  },
  {
    name: 'The Pizza Lab',
    description: 'Wood-fired artisan pizzas with creative toppings and homemade sauces. Each pizza is a flavor experiment.',
    cuisineTypes: ['Pizza', 'Italian'],
    address: { street: '33 ECR Road', city: 'Chennai', state: 'Tamil Nadu', pincode: '600041' },
    location: { type: 'Point', coordinates: [80.2590, 12.9816] },
    coverImage: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&h=400&fit=crop',
    kitchenCamUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&loop=1',
    isLive: false,
    chefProfile: { name: 'Chef Marco', bio: 'Trained in Naples, experiments in Chennai. Bringing true artisan pizza making techniques.', photo: 'https://picsum.photos/seed/marco/200/200', signatureDish: 'Truffle Margherita' },
    carbonScore: 30,
    hasGreenBadge: false,
    isApproved: true,
    isOpen: true,
    openingHours: { open: '12:00', close: '23:00' },
    rating: 4.7,
    totalRatings: 489,
    commissionRate: 14,
    estimatedDeliveryTime: 40,
  },
  {
    name: 'Green Leaf Bowl',
    description: 'Plant-based bowls, smoothies, and clean-eating meals. Freshly sourced organic ingredients for the health-conscious.',
    cuisineTypes: ['Healthy', 'Vegan'],
    address: { street: '9 Adyar Bridge Rd', city: 'Chennai', state: 'Tamil Nadu', pincode: '600020' },
    location: { type: 'Point', coordinates: [80.2574, 13.0067] },
    coverImage: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=400&fit=crop',
    kitchenCamUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&loop=1',
    isLive: true,
    chefProfile: { name: 'Chef Priya', bio: 'Vegan nutrition expert and raw food specialist. Transforming simple ingredients into superfoods.', photo: 'https://picsum.photos/seed/priya/200/200', signatureDish: 'Rainbow Buddha Bowl' },
    carbonScore: 95,
    hasGreenBadge: true,
    isApproved: true,
    isOpen: false,
    openingHours: { open: '08:00', close: '20:00' },
    rating: 4.3,
    totalRatings: 201,
    commissionRate: 10,
    estimatedDeliveryTime: 20,
  },
  {
    name: 'Sweet Spot',
    description: 'Handcrafted desserts, freshly baked cakes, and artisan confections. Every bite is a celebration.',
    cuisineTypes: ['Desserts', 'Bakery'],
    address: { street: '56 Nungambakkam High Rd', city: 'Chennai', state: 'Tamil Nadu', pincode: '600034' },
    location: { type: 'Point', coordinates: [80.2438, 13.0569] },
    coverImage: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&h=400&fit=crop',
    kitchenCamUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&loop=1',
    isLive: false,
    chefProfile: { name: 'Chef Anita', bio: 'Pastry chef trained at Le Cordon Bleu. Creating magic with sugar and flour.', photo: 'https://picsum.photos/seed/anita/200/200', signatureDish: 'Belgian Chocolate Truffle Cake' },
    carbonScore: 60,
    hasGreenBadge: false,
    isApproved: true,
    isOpen: true,
    openingHours: { open: '09:00', close: '21:00' },
    rating: 4.6,
    totalRatings: 378,
    commissionRate: 12,
    estimatedDeliveryTime: 15,
  },
];

const seedMenuItems = {
  'Madras Kitchen': [
    { name: 'Ghee Roast Dosa', description: 'Crispy dosa roasted in pure ghee with sambar and chutney', price: 120, category: 'Main Course', dietaryTags: ['jain', 'gluten-free'], carbonEstimate: 8, isAvailable: true, isSignatureDish: true },
    { name: 'Filter Coffee', description: 'Traditional South Indian filter coffee with chicory blend', price: 40, category: 'Beverages', dietaryTags: ['gluten-free', 'jain'], carbonEstimate: 3, isAvailable: true, isSignatureDish: false },
    { name: 'Chettinad Chicken', description: 'Spicy chicken curry with aromatic Chettinad spices', price: 220, category: 'Main Course', dietaryTags: ['spicy', 'gluten-free'], carbonEstimate: 18, isAvailable: true, isSignatureDish: false },
    { name: 'Idli Vada Combo', description: 'Soft fluffy idlis served with crispy medu vada', price: 90, category: 'Breakfast', dietaryTags: ['vegan', 'gluten-free'], carbonEstimate: 5, isAvailable: true, isSignatureDish: false },
    { name: 'Mutton Chukka', description: 'Dry roasted mutton pieces with authentic spices', price: 280, category: 'Starters', dietaryTags: ['spicy', 'gluten-free'], carbonEstimate: 25, isAvailable: true, isSignatureDish: false },
  ],
  'Punjab Express': [
    { name: 'Butter Chicken', description: 'Tender chicken in creamy tomato-butter sauce', price: 280, category: 'Main Course', dietaryTags: ['contains-nuts', 'gluten-free'], carbonEstimate: 22, isAvailable: true, isSignatureDish: true },
    { name: 'Hyderabadi Biryani', description: 'Fragrant basmati rice layered with marinated meat and spices', price: 320, category: 'Biryani', dietaryTags: ['spicy', 'gluten-free'], carbonEstimate: 20, isAvailable: true, isSignatureDish: true },
    { name: 'Dal Makhani', description: 'Slow-cooked black lentils in butter and cream', price: 180, category: 'Main Course', dietaryTags: ['jain', 'gluten-free'], carbonEstimate: 10, isAvailable: true, isSignatureDish: false },
    { name: 'Paneer Tikka', description: 'Tandoor grilled paneer cubes marinated in spices', price: 220, category: 'Starters', dietaryTags: ['jain', 'spicy'], carbonEstimate: 12, isAvailable: true, isSignatureDish: false },
    { name: 'Garlic Naan', description: 'Soft flatbread topped with garlic and butter', price: 60, category: 'Breads', dietaryTags: ['jain'], carbonEstimate: 4, isAvailable: true, isSignatureDish: false },
  ],
  'Dragon Wok': [
    { name: 'Hakka Noodles', description: 'Stir-fried noodles with vegetables and soy sauce', price: 160, category: 'Main Course', dietaryTags: ['vegan'], carbonEstimate: 12, isAvailable: true, isSignatureDish: false },
    { name: 'Chilli Paneer', description: 'Crispy paneer cubes in spicy Indo-Chinese sauce', price: 200, category: 'Starters', dietaryTags: ['jain', 'spicy'], carbonEstimate: 14, isAvailable: true, isSignatureDish: true },
    { name: 'Manchow Soup', description: 'Spicy vegetable soup with crispy noodle topping', price: 120, category: 'Starters', dietaryTags: ['vegan', 'spicy'], carbonEstimate: 6, isAvailable: true, isSignatureDish: false },
    { name: 'Chicken Fried Rice', description: 'Classic wok-tossed rice with chicken and veggies', price: 210, category: 'Main Course', dietaryTags: ['gluten-free'], carbonEstimate: 16, isAvailable: true, isSignatureDish: false },
    { name: 'Spring Rolls', description: 'Crispy fried rolls stuffed with vegetables', price: 140, category: 'Starters', dietaryTags: ['vegan'], carbonEstimate: 8, isAvailable: true, isSignatureDish: false },
  ],
  'The Pizza Lab': [
    { name: 'Truffle Margherita', description: 'San Marzano tomato, mozzarella, and black truffle oil', price: 450, category: 'Pizza', dietaryTags: ['jain', 'contains-nuts'], carbonEstimate: 16, isAvailable: true, isSignatureDish: true },
    { name: 'BBQ Chicken Pizza', description: 'Smoky BBQ sauce, grilled chicken, red onion, cilantro', price: 380, category: 'Pizza', dietaryTags: ['spicy'], carbonEstimate: 20, isAvailable: true, isSignatureDish: false },
    { name: 'Garlic Breadsticks', description: 'Freshly baked breadsticks with garlic butter and herbs', price: 150, category: 'Sides', dietaryTags: ['jain'], carbonEstimate: 8, isAvailable: true, isSignatureDish: false },
    { name: 'Pepperoni Paradise', description: 'Loaded with double premium pepperoni and mozzarella', price: 420, category: 'Pizza', dietaryTags: ['spicy'], carbonEstimate: 22, isAvailable: true, isSignatureDish: false },
    { name: 'Pesto Pasta', description: 'Penne tossed in fresh basil pesto cream sauce', price: 280, category: 'Pasta', dietaryTags: ['jain', 'contains-nuts'], carbonEstimate: 12, isAvailable: true, isSignatureDish: false },
  ],
  'Green Leaf Bowl': [
    { name: 'Rainbow Buddha Bowl', description: 'Quinoa, roasted veggies, avocado, tahini dressing', price: 280, category: 'Bowls', dietaryTags: ['vegan', 'gluten-free', 'diabetic-safe'], carbonEstimate: 5, isAvailable: true, isSignatureDish: true },
    { name: 'Keto Avocado Salad', description: 'Mixed greens, avocado, nuts, seeds, olive oil dressing', price: 240, category: 'Salads', dietaryTags: ['vegan', 'gluten-free', 'keto'], carbonEstimate: 4, isAvailable: true, isSignatureDish: false },
    { name: 'Green Detox Smoothie', description: 'Spinach, banana, almond milk, chia seeds', price: 160, category: 'Beverages', dietaryTags: ['vegan', 'gluten-free', 'dairy-free'], carbonEstimate: 3, isAvailable: true, isSignatureDish: false },
    { name: 'Tofu Scramble Wrap', description: 'Spiced tofu, spinach, and salsa in a whole wheat wrap', price: 210, category: 'Wraps', dietaryTags: ['vegan', 'dairy-free'], carbonEstimate: 6, isAvailable: true, isSignatureDish: false },
    { name: 'Acai Berry Bowl', description: 'Frozen acai puree topped with granola and fresh fruits', price: 290, category: 'Bowls', dietaryTags: ['vegan', 'gluten-free'], carbonEstimate: 4, isAvailable: true, isSignatureDish: false },
  ],
  'Sweet Spot': [
    { name: 'Belgian Chocolate Truffle Cake', description: 'Rich 3-layer chocolate cake with ganache frosting', price: 350, category: 'Cakes', dietaryTags: ['jain', 'contains-nuts'], carbonEstimate: 12, isAvailable: true, isSignatureDish: true },
    { name: 'Mango Cheesecake', description: 'Creamy New York style cheesecake with Alphonso mango', price: 280, category: 'Cakes', dietaryTags: ['jain'], carbonEstimate: 10, isAvailable: true, isSignatureDish: false },
    { name: 'Classic Tiramisu', description: 'Espresso-soaked ladyfingers with mascarpone cream', price: 300, category: 'Desserts', dietaryTags: ['jain'], carbonEstimate: 9, isAvailable: true, isSignatureDish: false },
    { name: 'Macaron Box (6 pcs)', description: 'Assorted French macarons with varied fillings', price: 450, category: 'Desserts', dietaryTags: ['gluten-free', 'contains-nuts'], carbonEstimate: 8, isAvailable: true, isSignatureDish: false },
    { name: 'Red Velvet Cupcake', description: 'Moist red velvet cake with cream cheese frosting', price: 120, category: 'Desserts', dietaryTags: ['jain'], carbonEstimate: 5, isAvailable: true, isSignatureDish: false },
  ],
};

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB for seeding');

    // Create Admin User
    const adminExists = await User.findOne({ email: 'admin@pottuparu.com' });
    if (!adminExists) {
      await User.create({
        email: 'admin@pottuparu.com',
        passwordHash: 'Admin@1234',
        phone: '9999999999',
        name: 'Pottu Paru Admin',
        role: 'admin',
        isActive: true
      });
      console.log('✅ Created Admin User');
    }

    // Check if restaurants already exist
    const existingCount = await Restaurant.countDocuments();
    if (existingCount > 0) {
      console.log(`⚠️  Database already has ${existingCount} restaurants. Skipping seed.`);
      console.log('   To re-seed, drop the restaurants and menuitems collections first.');
      process.exit(0);
    }

    // Create restaurant owner users
    const ownerEmails = [
      'madras@pottuparu.com', 'punjab@pottuparu.com', 'dragon@pottuparu.com',
      'pizza@pottuparu.com', 'greenleaf@pottuparu.com', 'sweetspot@pottuparu.com'
    ];
    const ownerIds = [];
    for (let i = 0; i < ownerEmails.length; i++) {
      let owner = await User.findOne({ email: ownerEmails[i] });
      if (!owner) {
        owner = await User.create({
          email: ownerEmails[i],
          passwordHash: 'Restaurant@1234',
          phone: `900000000${i}`,
          name: `Restaurant Owner ${i + 1}`,
          role: 'restaurant',
          isActive: true
        });
      }
      ownerIds.push(owner._id);
    }
    console.log(`✅ Created ${ownerIds.length} restaurant owner accounts`);

    // Assign ownerId to each restaurant
    const restaurantsWithOwners = seedRestaurants.map((r, i) => ({
      ...r,
      ownerId: ownerIds[i]
    }));

    // Create restaurants
    const createdRestaurants = await Restaurant.insertMany(restaurantsWithOwners);
    console.log(`✅ Created ${createdRestaurants.length} restaurants`);

    // Create menu items for each restaurant
    let totalMenuItems = 0;
    for (const restaurant of createdRestaurants) {
      const items = seedMenuItems[restaurant.name];
      if (items) {
        const menuItems = items.map((item) => ({
          ...item,
          restaurantId: restaurant._id,
          image: `https://picsum.photos/seed/${item.name.replace(/\s+/g, '')}/400/300`,
        }));
        await MenuItem.insertMany(menuItems);
        totalMenuItems += menuItems.length;
      }
    }
    console.log(`✅ Created ${totalMenuItems} menu items`);

    // Create promo codes
    await PromoCode.deleteMany({ code: { $in: ['POTTU50', 'NEWUSER', 'GROUPSAVE'] } });
    await PromoCode.insertMany([
      {
        code: "POTTU50",
        discountType: "flat",
        discountValue: 50,
        minOrderValue: 200,
        maxUses: 1000,
        validFrom: new Date(),
        validTo: new Date(Date.now() + 30*24*60*60*1000),
        isActive: true
      },
      {
        code: "NEWUSER",
        discountType: "percentage",
        discountValue: 20,
        minOrderValue: 0,
        maxUses: 1000,
        validFrom: new Date(),
        validTo: new Date(Date.now() + 30*24*60*60*1000),
        isActive: true
      },
      {
        code: "GROUPSAVE",
        discountType: "flat",
        discountValue: 30,
        minOrderValue: 500,
        maxUses: 1000,
        validFrom: new Date(),
        validTo: new Date(Date.now() + 30*24*60*60*1000),
        isActive: true
      }
    ]);
    console.log(`✅ Created 3 promo codes`);

    // Meal Plans — skipped during seed (require real customer + menuItem IDs)
    // Users can create meal plans through the app after registration
    console.log(`ℹ️  Meal Plans skipped (created via app)`);

    console.log('\n🎉 Seed completed successfully!');
    console.log('   Restaurants:', createdRestaurants.map((r) => r.name).join(', '));
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exit(1);
  }
};

seedDatabase();
