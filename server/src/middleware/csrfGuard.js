const env = require('../config/env');
const ApiError = require('../utils/apiError');

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function csrfGuard(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  // 1. Require custom header X-Requested-With on state-changing requests
  // (Browsers prevent cross-origin simple form submissions from setting custom headers without CORS preflight)
  const requestedWith = req.headers['x-requested-with'];
  if (!requestedWith || String(requestedWith).trim().length === 0) {
    return next(
      new ApiError(
        403,
        'CSRF protection: state-changing requests must include the X-Requested-With header.'
      )
    );
  }

  // 2. If Origin or Referer header is provided by the browser, verify it matches allowed origin
  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;
  const allowedOrigin = env.clientOrigin;

  if (originHeader && allowedOrigin) {
    const requestHost = req.headers.host ? `${req.protocol}://${req.headers.host}` : '';
    if (originHeader !== allowedOrigin && originHeader !== requestHost) {
      return next(
        new ApiError(
          403,
          'CSRF protection: request Origin header is not permitted.'
        )
      );
    }
  } else if (refererHeader && allowedOrigin) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      const requestHost = req.headers.host ? `${req.protocol}://${req.headers.host}` : '';
      if (refOrigin !== allowedOrigin && refOrigin !== requestHost) {
        return next(
          new ApiError(
            403,
            'CSRF protection: request Referer header is not permitted.'
          )
        );
      }
    } catch (_err) {
      return next(new ApiError(403, 'CSRF protection: malformed Referer header.'));
    }
  }

  return next();
}

module.exports = csrfGuard;
