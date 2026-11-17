const ApiError = require('../utils/apiError');

function notFound(req, _res, next) {
  next(
    new ApiError(404, `API endpoint not found: ${req.method} ${req.originalUrl}`)
  );
}

module.exports = notFound;
