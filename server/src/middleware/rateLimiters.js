const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (env.isTest) {
      const testBucket = req.headers['x-test-ratelimit-bucket'];
      if (testBucket) return `test-bucket-${testBucket}`;
      return `test-bypass-${Date.now()}-${Math.random()}`;
    }
    return req.ip || 'unknown-ip';
  },
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      message:
        'Too many login attempts from this IP address. Please wait 15 minutes before trying again.',
      errors: [],
    });
  },
});

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many requests. Please slow down and try again shortly.',
      errors: [],
    });
  },
});

module.exports = {
  loginRateLimiter,
  apiRateLimiter,
};
