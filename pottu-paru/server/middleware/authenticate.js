const { auth, db } = require('../config/firebase');

/**
 * Authenticate middleware using Firebase Auth
 * Verifies Bearer token from Authorization header and attaches user profile to req.
 */
const authenticate = async (req, res, next) => {
  try {
    let token = null;
    
    // Check Authorization header first
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split('Bearer ')[1];
    } 
    // Fallback to cookie
    else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    const decodedToken = await auth.verifyIdToken(token);
    const uid = decodedToken.uid;

    // Fetch user profile from Firestore
    const userDoc = await db.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
       // If user authenticated but profile missing, we can create a temporary object
       // but typically registration handles this.
       return res.status(401).json({
         success: false,
         message: 'User profile not found in Firestore.',
       });
    }

    const userData = userDoc.data();

    if (userData.status === 'banned') {
      return res.status(403).json({
        success: false,
        message: 'Account suspended. Please contact support.',
      });
    }

    // Attach user info to request (maintaining compatibility with existing route logic)
    req.user = {
      userId: uid,
      uid: uid,
      role: userData.role || 'customer',
      email: decodedToken.email,
      name: userData.name
    };

    next();
  } catch (error) {
    console.error('Auth Middleware Error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
};

module.exports = authenticate;
