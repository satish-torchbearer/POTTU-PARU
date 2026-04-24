const GroupCart = require('../models/GroupCart');
const crypto = require('crypto');

exports.createGroupCart = async (req, res, next) => {
  try {
    const { restaurantId } = req.body;
    const token = crypto.randomBytes(4).toString('hex');

    const cart = new GroupCart({
      createdBy: req.user.userId,
      restaurantId,
      shareLink: token,
      participants: [{
        userId: req.user.userId,
        items: [],
        subtotal: 0
      }]
    });

    await cart.save();
    res.status(201).json({ success: true, token });
  } catch (error) {
    next(error);
  }
};

exports.getGroupCart = async (req, res, next) => {
  try {
    const { token } = req.params;
    const cart = await GroupCart.findOne({ shareLink: token })
      .populate('participants.userId', 'name email');
    
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    
    // Add current user to participants if not exists
    const userExists = cart.participants.find(p => p.userId._id.toString() === req.user.userId);
    if (!userExists) {
      cart.participants.push({
        userId: req.user.userId,
        items: [],
        subtotal: 0
      });
      await cart.save();
    }

    res.json({ success: true, data: cart });
  } catch (error) {
    next(error);
  }
};

exports.updateGroupCartItems = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { items, subtotal } = req.body;
    
    const cart = await GroupCart.findOne({ shareLink: token });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    if (cart.status !== 'active') return res.status(400).json({ success: false, message: 'Cart is locked' });

    const participant = cart.participants.find(p => p.userId.toString() === req.user.userId);
    if (participant) {
      participant.items = items;
      participant.subtotal = subtotal;
    }

    await cart.save();
    
    const updatedCart = await GroupCart.findById(cart._id).populate('participants.userId', 'name');
    res.json({ success: true, data: updatedCart });
  } catch (error) {
    next(error);
  }
};

exports.lockGroupCart = async (req, res, next) => {
  try {
    const { token } = req.params;
    const cart = await GroupCart.findOne({ shareLink: token });
    
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    if (cart.createdBy.toString() !== req.user.userId) return res.status(403).json({ success: false, message: 'Only host can lock' });

    cart.status = 'locked';
    await cart.save();
    
    res.json({ success: true, data: cart });
  } catch (error) {
    next(error);
  }
};

exports.updatePaymentMode = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { paymentMode } = req.body;
    
    const cart = await GroupCart.findOne({ shareLink: token });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    if (cart.createdBy.toString() !== req.user.userId) return res.status(403).json({ success: false, message: 'Only host can change mode' });

    cart.paymentMode = paymentMode;
    
    if (paymentMode === 'split-payment') {
      cart.splitPayments = cart.participants.map(p => ({
        userId: p.userId,
        amount: p.subtotal,
        isPaid: false
      }));
    }

    await cart.save();
    res.json({ success: true, data: cart });
  } catch (error) {
    next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { status } = req.body;
    
    const cart = await GroupCart.findOne({ shareLink: token });
    cart.status = status;
    await cart.save();
    
    res.json({ success: true, data: cart });
  } catch (error) {
    next(error);
  }
};
