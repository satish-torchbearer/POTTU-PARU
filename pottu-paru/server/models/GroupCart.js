const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  items: [{
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  }],
  subtotal: {
    type: Number,
    default: 0,
    min: 0,
  },
}, { _id: true });

const groupCartSchema = new mongoose.Schema({
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator ID is required'],
  },
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
  },
  shareLink: {
    type: String,
    unique: true,
    required: [true, 'Share link is required'],
  },
  participants: [participantSchema],
  status: {
    type: String,
    enum: ['open', 'locked', 'checkout', 'ordered'],
    default: 'open',
  },
  paymentMode: {
    type: String,
    enum: ['host-pays', 'split-payment'],
    default: 'host-pays'
  },
  splitPayments: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: Number,
    isPaid: { type: Boolean, default: false }
  }],
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

groupCartSchema.index({ shareLink: 1 });
groupCartSchema.index({ createdBy: 1 });
groupCartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

module.exports = mongoose.model('GroupCart', groupCartSchema);
