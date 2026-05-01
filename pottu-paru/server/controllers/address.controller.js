const { db } = require('../config/firebase');

// Addresses are now stored in Firestore subcollections (users/{uid}/addresses)
// These endpoints use Firestore directly instead of MongoDB User model

exports.getAddresses = async (req, res, next) => {
  try {
    const snap = await db.collection('users').doc(req.user.userId).collection('addresses').get();
    const addresses = [];
    snap.forEach(doc => addresses.push({ _id: doc.id, ...doc.data() }));
    res.status(200).json({ success: true, data: addresses });
  } catch (error) {
    next(error);
  }
};

exports.addAddress = async (req, res, next) => {
  try {
    const { label, street, city, state, pincode, coordinates } = req.body;
    
    const newAddress = { label, street, city, state, pincode };
    if (coordinates) {
      newAddress.location = { type: 'Point', coordinates };
    }

    const docRef = await db.collection('users').doc(req.user.userId).collection('addresses').add(newAddress);
    res.status(201).json({ success: true, data: { _id: docRef.id, ...newAddress } });
  } catch (error) {
    next(error);
  }
};

exports.removeAddress = async (req, res, next) => {
  try {
    await db.collection('users').doc(req.user.userId).collection('addresses').doc(req.params.addressId).delete();
    res.status(200).json({ success: true, message: 'Address removed' });
  } catch (error) {
    next(error);
  }
};
