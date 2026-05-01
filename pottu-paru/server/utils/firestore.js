const { admin, db } = require('../config/firebase');

/**
 * Helper to convert Firestore snapshots to Mongoose-like objects
 */
const toObj = (doc) => {
  if (!doc.exists) return null;
  return { _id: doc.id, id: doc.id, ...doc.data() };
};

/**
 * Helper to convert QuerySnapshots to arrays
 */
const toArr = (snap) => {
  const result = [];
  snap.forEach(doc => result.push(toObj(doc)));
  return result;
};

module.exports = { toObj, toArr, db, admin };
