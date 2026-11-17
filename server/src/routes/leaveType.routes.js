const express = require('express');
const leaveTypesController = require('../controllers/leaveTypes.controller');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/', leaveTypesController.listLeaveTypes);
router.get(
  '/:id',
  validateObjectId('id'),
  leaveTypesController.getLeaveTypeById
);
router.post(
  '/',
  requireRole('admin'),
  leaveTypesController.createLeaveType
);
router.put(
  '/:id',
  requireRole('admin'),
  validateObjectId('id'),
  leaveTypesController.updateLeaveType
);
router.delete(
  '/:id',
  requireRole('admin'),
  validateObjectId('id'),
  leaveTypesController.deleteLeaveType
);

module.exports = router;
