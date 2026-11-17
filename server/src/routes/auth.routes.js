const express = require('express');
const authController = require('../controllers/auth.controller');
const requireAuth = require('../middleware/requireAuth');
const { loginRateLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', loginRateLimiter, authController.login);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);
router.patch('/change-password', requireAuth, authController.changePassword);

module.exports = router;
