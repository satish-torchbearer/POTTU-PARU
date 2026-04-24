/**
 * Authorise middleware factory
 * Returns middleware that checks if the authenticated user's role
 * is in the list of allowed roles.
 *
 * Usage: authorise('admin', 'restaurant')
 */
const authorise = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not authorised for this resource.`,
      });
    }

    next();
  };
};

module.exports = authorise;
