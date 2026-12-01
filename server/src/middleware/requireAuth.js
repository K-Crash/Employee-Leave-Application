const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const requireAuth = asyncHandler(async (req, res, next) => {
  if (!req.session || !req.session.userId) {
    throw new ApiError(401, 'Authentication required. Please log in to continue.');
  }

  const user = await User.findById(req.session.userId);
  if (
    !user ||
    !user.isActive ||
    (user.accountStatus && user.accountStatus !== 'Approved')
  ) {
    await new Promise((resolve) => {
      req.session.destroy(() => resolve());
    });
    res.clearCookie('cvsu.leave.sid');
    throw new ApiError(
      401,
      'Your session is no longer valid or your account is not approved/active.'
    );
  }

  req.user = user;
  next();
});

module.exports = requireAuth;
