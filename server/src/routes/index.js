const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const applicationRoutes = require('./application.routes');
const leaveTypeRoutes = require('./leaveType.routes');
const userRoutes = require('./user.routes');
const dashboardRoutes = require('./dashboard.routes');
const reportRoutes = require('./report.routes');
const logRoutes = require('./log.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: 'ok',
    db: isConnected ? 'connected' : 'disconnected',
  });
});

router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);
router.use('/leave-types', leaveTypeRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/logs', logRoutes);

module.exports = router;
