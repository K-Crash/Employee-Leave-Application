const env = require('../config/env');
const ApiError = require('../utils/apiError');

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

function isOriginAllowed(candidateOrigin, req) {
  if (!candidateOrigin) return true;

  const allowedList = String(env.clientOrigin || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (allowedList.includes(candidateOrigin)) {
    return true;
  }

  const forwardedProto =
    req && req.headers && req.headers['x-forwarded-proto']
      ? String(req.headers['x-forwarded-proto']).split(',')[0].trim()
      : '';
  const proto = forwardedProto || (req ? req.protocol : 'https');
  const requestHost =
    req && req.headers && req.headers.host
      ? `${proto}://${req.headers.host}`
      : '';
  if (requestHost && candidateOrigin === requestHost) {
    return true;
  }

  const isLocalConfig =
    !env.isProd || allowedList.some((o) => LOCAL_ORIGIN_REGEX.test(o));
  if (isLocalConfig && LOCAL_ORIGIN_REGEX.test(candidateOrigin)) {
    return true;
  }

  return false;
}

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

  if (originHeader) {
    if (!isOriginAllowed(originHeader, req)) {
      return next(
        new ApiError(
          403,
          'CSRF protection: request Origin header is not permitted.'
        )
      );
    }
  } else if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (!isOriginAllowed(refOrigin, req)) {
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
module.exports.isOriginAllowed = isOriginAllowed;
