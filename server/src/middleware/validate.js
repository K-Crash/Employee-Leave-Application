const mongoose = require('mongoose');
const ApiError = require('../utils/apiError');

function validateObjectId(paramName = 'id') {
  return function objectIdValidator(req, _res, next) {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(String(value))) {
      return next(
        new ApiError(400, `Invalid ${paramName} parameter.`, [
          {
            field: paramName,
            message: `Parameter "${paramName}" must be a valid 24-character ObjectId.`,
          },
        ])
      );
    }
    return next();
  };
}

module.exports = {
  validateObjectId,
};
