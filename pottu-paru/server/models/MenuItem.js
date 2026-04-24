const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
  },
  name: {
    type: String,
    required: [true, 'Menu item name is required'],
    trim: true,
    maxlength: [150, 'Name cannot exceed 150 characters'],
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
  },
  image: {
    type: String,
    default: '',
  },
  dietaryTags: [{
    type: String,
    enum: [
      'diabetic-safe', 'keto', 'jain', 'gluten-free',
      'low-sodium', 'vegan', 'spicy', 'contains-nuts', 'dairy-free',
    ],
  }],
  carbonEstimate: {
    type: Number,
    default: 0,
    min: 0,
  },
  isAvailable: {
    type: Boolean,
    default: true,
  },
  isSignatureDish: {
    type: Boolean,
    default: false,
  },
  aiTagReviewNeeded: {
    type: Boolean,
    default: false,
  },
  aiSuggestedTags: [{
    type: String
  }],
  aiValidatedAt: {
    type: Date,
  },
  aiConfidence: {
    type: Number,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

menuItemSchema.index({ restaurantId: 1, isAvailable: 1 });
menuItemSchema.index({ dietaryTags: 1 });

module.exports = mongoose.model('MenuItem', menuItemSchema);
