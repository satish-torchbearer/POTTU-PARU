const User = require('../models/User');

exports.getAddresses = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    res.status(200).json({ success: true, data: user.addresses || [] });
  } catch (error) {
    next(error);
  }
};

exports.addAddress = async (req, res, next) => {
  try {
    const { label, street, city, state, pincode, coordinates } = req.body;
    
    const user = await User.findById(req.user.userId);
    
    const newAddress = { label, street, city, state, pincode };
    if (coordinates) {
      newAddress.location = { type: 'Point', coordinates };
    }

    user.addresses.push(newAddress);
    await user.save();

    res.status(201).json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};

exports.removeAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.params.addressId);
    await user.save();
    
    res.status(200).json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};
