const env = require('../config/env');
const ApiError = require('../utils/apiError');

function errorHandler(err, _req, res, _next) {
  let statusCode = 500;
  let message = 'Something went wrong. Please try again later.';
  let errors = [];

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors || [];
  } else if (err && err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    errors = Object.values(err.errors).map((item) => ({
      field: item.path || 'field',
      message: item.message,
    }));
    message = errors[0] ? errors[0].message : 'Validation failed.';
  } else if (err && err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value provided for field "${err.path}".`;
    errors = [{ field: err.path || 'id', message }];
  } else if (err && err.code === 11000) {
    statusCode = 409;
    const duplicateField = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    message = `A record with that ${duplicateField} already exists.`;
    errors = [{ field: duplicateField, message }];
  } else if (err && err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  } else if (err && err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload is too large.';
  } else if (!env.isTest) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}

module.exports = errorHandler;
