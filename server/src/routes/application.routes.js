const express = require('express');
const applicationsController = require('../controllers/applications.controller');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const { validateObjectId } = require('../middleware/validate');
const { uploadSupportingDocument } = require('../middleware/upload');

const router = express.Router();

router.use(requireAuth);

// Employee balance endpoint must come before /:id
router.get(
  '/balance/me',
  requireRole('employee'),
  applicationsController.getMyBalances
);

router.get('/', applicationsController.listApplications);

router.post(
  '/',
  requireRole('employee'),
  uploadSupportingDocument('document'),
  applicationsController.createApplication
);

router.get(
  '/:id',
  validateObjectId('id'),
  applicationsController.getApplicationById
);

router.put(
  '/:id',
  requireRole('employee'),
  validateObjectId('id'),
  uploadSupportingDocument('document'),
  applicationsController.updateApplication
);

router.patch(
  '/:id/review',
  requireRole('admin'),
  validateObjectId('id'),
  applicationsController.reviewApplication
);

router.delete(
  '/:id',
  validateObjectId('id'),
  applicationsController.deleteApplication
);

router.get(
  '/:id/document',
  validateObjectId('id'),
  applicationsController.streamApplicationDocument
);

module.exports = router;
