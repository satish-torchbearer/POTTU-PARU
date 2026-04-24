const PromoCode = require('../models/PromoCode');

exports.validatePromo = async (req, res, next) => {
  try {
    const { code, orderTotal } = req.body;

    if (!code) {
      return res.status(400).json({ valid: false, message: 'Promo code is required' });
    }

    const promo = await PromoCode.findOne({ code: code.toUpperCase() });

    if (!promo) {
      return res.status(404).json({ valid: false, message: 'Invalid promo code' });
    }

    if (!promo.isActive) {
      return res.status(400).json({ valid: false, message: 'Promo code is no longer active' });
    }

    const now = new Date();
    if (now < promo.validFrom || now > promo.validTo) {
      return res.status(400).json({ valid: false, message: 'Promo code is expired or not yet valid' });
    }

    if (promo.usedCount >= promo.maxUses) {
      return res.status(400).json({ valid: false, message: 'Promo code usage limit reached' });
    }

    if (orderTotal < promo.minOrderValue) {
      return res.status(400).json({ 
        valid: false, 
        message: `Minimum order value for this promo is ₹${promo.minOrderValue}` 
      });
    }

    // Calculate discount amount
    let discountAmount = 0;
    if (promo.discountType === 'flat') {
      discountAmount = promo.discountValue;
    } else if (promo.discountType === 'percentage') {
      discountAmount = (orderTotal * promo.discountValue) / 100;
      if (promo.maxDiscount && discountAmount > promo.maxDiscount) {
         discountAmount = promo.maxDiscount;
      }
    }

    res.status(200).json({
      valid: true,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      discountAmount,
    });
  } catch (error) {
    next(error);
  }
};
