const ApiError = require('../utils/apiError');
const { logActivity } = require('../utils/logActivity');

function requireRole(...allowedRoles) {
  return async function roleMiddleware(req, _res, next) {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      await logActivity({
        req,
        user: req.user,
        action: 'ACCESS_DENIED',
        entity: 'Route',
        details: `Role "${req.user.role}" denied access to ${req.method} ${req.originalUrl}`,
      });
      return next(
        new ApiError(
          403,
          'Forbidden: you do not have permission to access this resource.'
        )
      );
    }

    return next();
  };
}

module.exports = requireRole;
