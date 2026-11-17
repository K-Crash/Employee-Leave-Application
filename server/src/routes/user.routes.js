const express = require('express');
const usersController = require('../controllers/users.controller');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

// Self-service profile update (any authenticated user) — must precede /:id
router.patch('/me/profile', usersController.updateMyProfile);

// Admin-only employee management endpoints
router.get('/', requireRole('admin'), usersController.listUsers);
router.post('/', requireRole('admin'), usersController.createUser);
router.get(
  '/:id',
  requireRole('admin'),
  validateObjectId('id'),
  usersController.getUserById
);
router.put(
  '/:id',
  requireRole('admin'),
  validateObjectId('id'),
  usersController.updateUser
);
router.delete(
  '/:id',
  requireRole('admin'),
  validateObjectId('id'),
  usersController.deleteUser
);
router.get(
  '/:id/applications',
  requireRole('admin'),
  validateObjectId('id'),
  usersController.getUserApplications
);

module.exports = router;
