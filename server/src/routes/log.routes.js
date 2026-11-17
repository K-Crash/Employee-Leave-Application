const express = require('express');
const logsController = require('../controllers/logs.controller');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', logsController.listActivityLogs);

module.exports = router;
