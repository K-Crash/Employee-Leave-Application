const express = require('express');
const reportsController = require('../controllers/reports.controller');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/leaves', reportsController.getLeaveReport);

module.exports = router;
