const jwt = require('jsonwebtoken');

/**
 * Generate an access token (short-lived)
 * Payload: { userId, role, email }
 * Expires: 7 days
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * Generate a refresh token (long-lived)
 * Payload: { userId }
 * Expires: 30 days
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    { userId: user._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '30d' }
  );
};

module.exports = { generateAccessToken, generateRefreshToken };
