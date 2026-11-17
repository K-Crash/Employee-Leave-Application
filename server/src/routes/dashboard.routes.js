const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.use(requireAuth);

router.get('/admin', requireRole('admin'), dashboardController.getAdminDashboard);
router.get(
  '/employee',
  requireRole('employee'),
  dashboardController.getEmployeeDashboard
);

module.exports = router;
