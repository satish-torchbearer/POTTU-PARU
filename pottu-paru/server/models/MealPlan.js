const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema({
  dayNumber: {
    type: Number,
    required: true,
    min: 1,
  },
  menuItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true,
  },
  scheduledTime: {
    type: String, // e.g. "12:30" or "19:00"
    required: true,
  },
}, { _id: false });

const mealPlanSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Customer ID is required'],
  },
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
  },
  planName: {
    type: String,
    required: [true, 'Plan name is required'],
    trim: true,
    maxlength: [100, 'Plan name cannot exceed 100 characters'],
  },
  durationDays: {
    type: Number,
    enum: {
      values: [5, 7],
      message: 'Duration must be 5 or 7 days',
    },
    required: true,
  },
  meals: {
    type: [mealSchema],
    validate: {
      validator: (v) => v.length > 0,
      message: 'Meal plan must contain at least one meal',
    },
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  nextOrderDate: {
    type: Date,
    default: null,
  },
  totalPrice: {
    type: Number,
    required: [true, 'Total price is required'],
    min: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

mealPlanSchema.index({ customerId: 1, isActive: 1 });

module.exports = mongoose.model('MealPlan', mealPlanSchema);
