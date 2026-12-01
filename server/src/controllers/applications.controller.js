const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const LeaveApplication = require('../models/LeaveApplication');
const LeaveType = require('../models/LeaveType');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  validateLeaveDates,
  toUtcMidnight,
  escapeRegex,
} = require('../utils/dateUtils');
const {
  getLeaveBalancesForUser,
  checkLeaveBalanceForRequest,
  findOverlappingApplication,
} = require('../utils/leaveBalance');
const {
  UPLOADS_DIR,
  removeUploadedFileIfExists,
} = require('../middleware/upload');
const { logActivity } = require('../utils/logActivity');
const {
  isMaternityLeaveType,
  isPaternityLeaveType,
  isLeaveTypeAllowedForSex,
  evaluateMaternityApplication,
  evaluatePaternityApplication,
} = require('../utils/parentalLeave');

const ALLOWED_SORTS = {
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  startDate: { startDate: 1 },
  '-startDate': { startDate: -1 },
  status: { status: 1, createdAt: -1 },
  '-status': { status: -1, createdAt: -1 },
};

const listApplications = asyncHandler(async (req, res) => {
  const {
    status,
    leaveType,
    applicant,
    department,
    from,
    to,
    q,
    page = '1',
    limit = '10',
    sort = '-createdAt',
  } = req.query;

  const filter = {};

  if (req.user.role === 'employee') {
    // Strictly enforce data privacy: employees only see their own applications
    filter.applicant = req.user._id;
  } else if (applicant && mongoose.Types.ObjectId.isValid(String(applicant))) {
    filter.applicant = new mongoose.Types.ObjectId(String(applicant));
  }

  if (status && ['Pending', 'Approved', 'Rejected'].includes(String(status))) {
    filter.status = String(status);
  }

  if (leaveType && mongoose.Types.ObjectId.isValid(String(leaveType))) {
    filter.leaveType = new mongoose.Types.ObjectId(String(leaveType));
  }

  if (from) {
    const fromDate = toUtcMidnight(String(from));
    if (fromDate) {
      filter.startDate = { ...(filter.startDate || {}), $gte: fromDate };
    }
  }

  if (to) {
    const toDate = toUtcMidnight(String(to));
    if (toDate) {
      const endOfDay = new Date(toDate.getTime());
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.endDate = { ...(filter.endDate || {}), $lte: endOfDay };
    }
  }

  // Department or text search across applicant name / reason
  if (req.user.role === 'admin' && department && String(department).trim()) {
    const deptUsers = await User.find({
      department: String(department).trim(),
    })
      .select('_id')
      .lean();
    const deptIds = deptUsers.map((u) => u._id);
    if (filter.applicant) {
      const matches = deptIds.some((id) => String(id) === String(filter.applicant));
      filter.applicant = matches ? filter.applicant : { $in: [] };
    } else {
      filter.applicant = { $in: deptIds };
    }
  }

  if (q && String(q).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(q).trim()), 'i');
    if (req.user.role === 'admin') {
      const matchingUsers = await User.find({
        $or: [{ name: safeRegex }, { email: safeRegex }, { department: safeRegex }],
      })
        .select('_id')
        .lean();
      const userIds = matchingUsers.map((u) => u._id);
      filter.$or = [{ reason: safeRegex }, { applicant: { $in: userIds } }];
    } else {
      filter.reason = safeRegex;
    }
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
  const sortSpec = ALLOWED_SORTS[String(sort)] || ALLOWED_SORTS['-createdAt'];

  const [total, items] = await Promise.all([
    LeaveApplication.countDocuments(filter),
    LeaveApplication.find(filter)
      .populate('applicant', 'name email department position role sex')
      .populate('leaveType', 'typeName maxDaysPerYear requiresDocument isActive')
      .populate('reviewedBy', 'name email role')
      .sort(sortSpec)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limitNum));

  return res.status(200).json({
    success: true,
    message: 'Leave applications retrieved successfully.',
    data: items,
    page: pageNum,
    limit: limitNum,
    total,
    totalPages,
  });
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = await LeaveApplication.findById(req.params.id)
    .populate('applicant', 'name email department position role sex')
    .populate('leaveType', 'typeName maxDaysPerYear requiresDocument description')
    .populate('reviewedBy', 'name email role');

  if (!application) {
    throw new ApiError(404, 'Leave application not found.');
  }

  const applicantId =
    application.applicant && application.applicant._id
      ? String(application.applicant._id)
      : String(application.applicant);

  if (req.user.role === 'employee' && applicantId !== String(req.user._id)) {
    await logActivity({
      req,
      user: req.user,
      action: 'ACCESS_DENIED',
      entity: 'LeaveApplication',
      entityId: application._id,
      details: `Employee attempted to view another user's leave application (${application._id}).`,
    });
    throw new ApiError(
      403,
      'Forbidden: you are only allowed to view your own leave applications.'
    );
  }

  return res.status(200).json({
    success: true,
    message: 'Leave application retrieved successfully.',
    data: application,
  });
});

const createApplication = asyncHandler(async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body || {};
    const errors = [];

    if (!leaveType || !mongoose.Types.ObjectId.isValid(String(leaveType))) {
      errors.push({
        field: 'leaveType',
        message: 'Please select a valid leave type.',
      });
    }

    const dateCheck = validateLeaveDates(startDate, endDate);
    if (!dateCheck.valid) {
      errors.push(...dateCheck.errors);
    }

    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
    if (trimmedReason.length < 10 || trimmedReason.length > 500) {
      errors.push({
        field: 'reason',
        message: 'Reason for leave must be between 10 and 500 characters.',
      });
    }

    if (errors.length > 0) {
      throw new ApiError(400, errors[0].message, errors);
    }

    const leaveTypeDoc = await LeaveType.findById(leaveType);
    if (!leaveTypeDoc || !leaveTypeDoc.isActive) {
      throw new ApiError(400, 'Selected leave type does not exist or is inactive.', [
        {
          field: 'leaveType',
          message: 'Selected leave type is invalid or no longer active.',
        },
      ]);
    }

    // Backend gender-based eligibility enforcement (RA 11210 / RA 8187)
    const isMaternity = isMaternityLeaveType(leaveTypeDoc);
    const isPaternity = isPaternityLeaveType(leaveTypeDoc);
    if (!isLeaveTypeAllowedForSex(leaveTypeDoc, req.user.sex)) {
      await logActivity({
        req,
        user: req.user,
        action: 'ACCESS_DENIED',
        entity: 'LeaveApplication',
        details: `Blocked unauthorized ${leaveTypeDoc.typeName} submission for employee with sex=${req.user.sex || 'unset'}.`,
      });
      if (!req.user.sex) {
        throw new ApiError(
          403,
          'Your registered sex is not yet set on your profile. Please contact the administrator to update your profile before applying for parental leave.',
          [
            {
              field: 'leaveType',
              message:
                'Missing sex on profile. Contact the administrator to update your profile.',
            },
          ]
        );
      }
      throw new ApiError(
        403,
        isMaternity
          ? 'Forbidden: Maternity Leave is only available to Female employees under RA 11210.'
          : 'Forbidden: Paternity Leave is only available to Male employees under RA 8187.',
        [
          {
            field: 'leaveType',
            message: isMaternity
              ? 'Maternity Leave is restricted to Female employees.'
              : 'Paternity Leave is restricted to Male employees.',
          },
        ]
      );
    }

    // Evaluate parental leave statutory rules when Maternity or Paternity Leave is selected
    let parentalPayload = {
      numberOfDays: dateCheck.workingDays,
      durationUnit: 'working',
      compensationType: 'Full Pay',
      parentalCategory: '',
      expectedDeliveryDate: null,
      actualDeliveryDate: null,
      statutoryEligible: true,
      eligibilityClassification: '',
      eligibilityIssues: [],
      maternityDetails: undefined,
      paternityDetails: undefined,
    };

    if (isMaternity) {
      const matEval = evaluateMaternityApplication({
        body: req.body,
        startDate: dateCheck.startDate,
        endDate: dateCheck.endDate,
        hasDocument: Boolean(req.uploadedDocument),
      });
      if (!matEval.valid) {
        throw new ApiError(400, matEval.errors[0].message, matEval.errors);
      }
      parentalPayload = {
        ...parentalPayload,
        ...matEval,
      };
    } else if (isPaternity) {
      const approvedDeliveriesInDb = await LeaveApplication.countDocuments({
        applicant: req.user._id,
        leaveType: leaveTypeDoc._id,
        status: 'Approved',
        statutoryEligible: { $ne: false },
      });
      const patEval = evaluatePaternityApplication({
        body: req.body,
        workingDays: dateCheck.workingDays,
        hasDocument: Boolean(req.uploadedDocument),
        employeeSex: req.user.sex,
        approvedDeliveriesInDb,
      });
      if (!patEval.valid) {
        throw new ApiError(400, patEval.errors[0].message, patEval.errors);
      }
      parentalPayload = {
        ...parentalPayload,
        ...patEval,
      };
    } else if (leaveTypeDoc.requiresDocument && !req.uploadedDocument) {
      throw new ApiError(
        400,
        `A supporting document is required when applying for ${leaveTypeDoc.typeName}.`,
        [
          {
            field: 'document',
            message: `${leaveTypeDoc.typeName} requires an attached supporting document (PDF, JPG, or PNG).`,
          },
        ]
      );
    }

    // Overlap check
    const overlap = await findOverlappingApplication({
      userId: req.user._id,
      startDate: dateCheck.startDate,
      endDate: dateCheck.endDate,
    });

    if (overlap) {
      throw new ApiError(
        409,
        `You already have an overlapping ${overlap.status} leave application covering those dates.`,
        [
          {
            field: 'startDate',
            message: 'Selected dates overlap with an existing Pending or Approved leave application.',
          },
        ]
      );
    }

    // Annual balance check (for standard leave types and statutory-eligible paternity leave;
    // maternity leave statutory category limits 105/120/60/30 are enforced by evaluateMaternityApplication)
    const skipGenericBalance =
      isMaternity || (isPaternity && !parentalPayload.statutoryEligible);

    if (!skipGenericBalance) {
      const balanceCheck = await checkLeaveBalanceForRequest({
        userId: req.user._id,
        leaveTypeId: leaveTypeDoc._id,
        startDate: dateCheck.startDate,
        requestedDays: parentalPayload.numberOfDays,
        mode: 'submit',
      });

      if (!balanceCheck.allowed) {
        throw new ApiError(400, balanceCheck.reason, [
          { field: 'endDate', message: balanceCheck.reason },
        ]);
      }
    }

    const created = await LeaveApplication.create({
      applicant: req.user._id,
      leaveType: leaveTypeDoc._id,
      startDate: dateCheck.startDate,
      endDate: dateCheck.endDate,
      reason: trimmedReason,
      status: 'Pending',
      numberOfDays: parentalPayload.numberOfDays,
      durationUnit: parentalPayload.durationUnit,
      compensationType: parentalPayload.compensationType,
      parentalCategory: parentalPayload.parentalCategory,
      expectedDeliveryDate: parentalPayload.expectedDeliveryDate,
      actualDeliveryDate: parentalPayload.actualDeliveryDate,
      statutoryEligible: parentalPayload.statutoryEligible,
      eligibilityClassification: parentalPayload.eligibilityClassification,
      eligibilityIssues: parentalPayload.eligibilityIssues,
      ...(parentalPayload.maternityDetails
        ? { maternityDetails: parentalPayload.maternityDetails }
        : {}),
      ...(parentalPayload.paternityDetails
        ? { paternityDetails: parentalPayload.paternityDetails }
        : {}),
      documentURL: req.uploadedDocument ? req.uploadedDocument.filename : '',
      originalDocumentName: req.uploadedDocument
        ? req.uploadedDocument.originalName
        : '',
    });

    const populated = await LeaveApplication.findById(created._id)
      .populate('applicant', 'name email department position role sex')
      .populate('leaveType', 'typeName maxDaysPerYear requiresDocument description');

    await logActivity({
      req,
      user: req.user,
      action: 'LEAVE_SUBMITTED',
      entity: 'LeaveApplication',
      entityId: created._id,
      details: `Submitted ${leaveTypeDoc.typeName}${
        parentalPayload.parentalCategory
          ? ` (${parentalPayload.parentalCategory})`
          : ''
      } — ${parentalPayload.numberOfDays} ${parentalPayload.durationUnit} day(s).`,
    });

    return res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully.',
      data: populated,
    });
  } catch (err) {
    if (req.uploadedDocument && req.uploadedDocument.filename) {
      removeUploadedFileIfExists(req.uploadedDocument.filename);
    }
    throw err;
  }
});

const updateApplication = asyncHandler(async (req, res) => {
  let oldFilenameToDelete = null;
  try {
    const application = await LeaveApplication.findById(req.params.id);
    if (!application) {
      throw new ApiError(404, 'Leave application not found.');
    }

    if (String(application.applicant) !== String(req.user._id)) {
      await logActivity({
        req,
        user: req.user,
        action: 'ACCESS_DENIED',
        entity: 'LeaveApplication',
        entityId: application._id,
        details: `Employee attempted to edit another user's leave application (${application._id}).`,
      });
      throw new ApiError(
        403,
        'Forbidden: you can only edit your own leave applications.'
      );
    }

    if (application.status !== 'Pending') {
      throw new ApiError(
        409,
        `Cannot edit this application because it has already been ${application.status.toLowerCase()}.`
      );
    }

    const {
      leaveType = application.leaveType,
      startDate = application.startDate,
      endDate = application.endDate,
      reason = application.reason,
      removeDocument,
    } = req.body || {};

    const errors = [];

    if (!leaveType || !mongoose.Types.ObjectId.isValid(String(leaveType))) {
      errors.push({
        field: 'leaveType',
        message: 'Please select a valid leave type.',
      });
    }

    const dateCheck = validateLeaveDates(startDate, endDate);
    if (!dateCheck.valid) {
      errors.push(...dateCheck.errors);
    }

    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
    if (trimmedReason.length < 10 || trimmedReason.length > 500) {
      errors.push({
        field: 'reason',
        message: 'Reason for leave must be between 10 and 500 characters.',
      });
    }

    if (errors.length > 0) {
      throw new ApiError(400, errors[0].message, errors);
    }

    const leaveTypeDoc = await LeaveType.findById(leaveType);
    if (!leaveTypeDoc || !leaveTypeDoc.isActive) {
      throw new ApiError(400, 'Selected leave type does not exist or is inactive.', [
        { field: 'leaveType', message: 'Selected leave type is invalid or inactive.' },
      ]);
    }

    if (!isLeaveTypeAllowedForSex(leaveTypeDoc, req.user.sex)) {
      throw new ApiError(
        403,
        'Forbidden: you are not eligible for this parental leave category based on your registered sex.'
      );
    }

    let nextDocUrl = application.documentURL;
    let nextOriginalName = application.originalDocumentName;

    const wantsRemove =
      removeDocument === 'true' || removeDocument === true || removeDocument === '1';

    if (req.uploadedDocument) {
      oldFilenameToDelete = application.documentURL;
      nextDocUrl = req.uploadedDocument.filename;
      nextOriginalName = req.uploadedDocument.originalName;
    } else if (wantsRemove) {
      oldFilenameToDelete = application.documentURL;
      nextDocUrl = '';
      nextOriginalName = '';
    }

    if (leaveTypeDoc.requiresDocument && !nextDocUrl) {
      throw new ApiError(
        400,
        `A supporting document is required for ${leaveTypeDoc.typeName}.`,
        [
          {
            field: 'document',
            message: `${leaveTypeDoc.typeName} requires an attached supporting document.`,
          },
        ]
      );
    }

    const overlap = await findOverlappingApplication({
      userId: req.user._id,
      startDate: dateCheck.startDate,
      endDate: dateCheck.endDate,
      excludeApplicationId: application._id,
    });

    if (overlap) {
      throw new ApiError(
        409,
        `Updated dates overlap with another ${overlap.status} leave application.`,
        [
          {
            field: 'startDate',
            message: 'Dates overlap with another Pending or Approved application.',
          },
        ]
      );
    }

    const balanceCheck = await checkLeaveBalanceForRequest({
      userId: req.user._id,
      leaveTypeId: leaveTypeDoc._id,
      startDate: dateCheck.startDate,
      requestedDays: dateCheck.workingDays,
      excludeApplicationId: application._id,
      mode: 'submit',
    });

    if (!balanceCheck.allowed) {
      throw new ApiError(400, balanceCheck.reason, [
        { field: 'endDate', message: balanceCheck.reason },
      ]);
    }

    application.leaveType = leaveTypeDoc._id;
    application.startDate = dateCheck.startDate;
    application.endDate = dateCheck.endDate;
    application.reason = trimmedReason;
    application.numberOfDays = dateCheck.workingDays;
    application.documentURL = nextDocUrl;
    application.originalDocumentName = nextOriginalName;

    await application.save();

    if (oldFilenameToDelete && oldFilenameToDelete !== nextDocUrl) {
      removeUploadedFileIfExists(oldFilenameToDelete);
    }

    const populated = await LeaveApplication.findById(application._id)
      .populate('applicant', 'name email department position role sex')
      .populate('leaveType', 'typeName maxDaysPerYear requiresDocument description');

    await logActivity({
      req,
      user: req.user,
      action: 'LEAVE_UPDATED',
      entity: 'LeaveApplication',
      entityId: application._id,
      details: `Updated Pending ${leaveTypeDoc.typeName} application (${dateCheck.workingDays} working day(s)).`,
    });

    return res.status(200).json({
      success: true,
      message: 'Leave application updated successfully.',
      data: populated,
    });
  } catch (err) {
    if (req.uploadedDocument && req.uploadedDocument.filename) {
      removeUploadedFileIfExists(req.uploadedDocument.filename);
    }
    throw err;
  }
});

const reviewApplication = asyncHandler(async (req, res) => {
  const { status, adminRemarks } = req.body || {};

  if (!status || !['Approved', 'Rejected'].includes(String(status))) {
    throw new ApiError(400, 'Review status must be either Approved or Rejected.', [
      { field: 'status', message: 'Status must be Approved or Rejected.' },
    ]);
  }

  const trimmedRemarks = typeof adminRemarks === 'string' ? adminRemarks.trim() : '';
  if (trimmedRemarks.length > 500) {
    throw new ApiError(400, 'Admin remarks must not exceed 500 characters.', [
      { field: 'adminRemarks', message: 'Remarks must not exceed 500 characters.' },
    ]);
  }

  if (status === 'Rejected' && trimmedRemarks.length === 0) {
    throw new ApiError(
      400,
      'Admin remarks are required when rejecting a leave application.',
      [
        {
          field: 'adminRemarks',
          message: 'Please provide a reason/remarks when rejecting an application.',
        },
      ]
    );
  }

  const application = await LeaveApplication.findById(req.params.id)
    .populate('applicant', 'name email department')
    .populate('leaveType', 'typeName maxDaysPerYear');

  if (!application) {
    throw new ApiError(404, 'Leave application not found.');
  }

  if (application.status !== 'Pending') {
    throw new ApiError(
      409,
      `This leave application has already been reviewed (${application.status}).`
    );
  }

  if (status === 'Approved') {
    const isMat = isMaternityLeaveType(application.leaveType);
    const isPatIneligible =
      isPaternityLeaveType(application.leaveType) &&
      application.statutoryEligible === false;
    if (!isMat && !isPatIneligible) {
      const balanceCheck = await checkLeaveBalanceForRequest({
        userId: application.applicant._id || application.applicant,
        leaveTypeId: application.leaveType._id || application.leaveType,
        startDate: application.startDate,
        requestedDays: application.numberOfDays,
        excludeApplicationId: application._id,
        mode: 'approve',
      });

      if (!balanceCheck.allowed) {
        throw new ApiError(400, balanceCheck.reason, [
          { field: 'status', message: balanceCheck.reason },
        ]);
      }
    }
  }

  application.status = status;
  application.adminRemarks = trimmedRemarks;
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  await application.save();

  const updated = await LeaveApplication.findById(application._id)
    .populate('applicant', 'name email department position role sex')
    .populate('leaveType', 'typeName maxDaysPerYear requiresDocument description')
    .populate('reviewedBy', 'name email role');

  await logActivity({
    req,
    user: req.user,
    action: status === 'Approved' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
    entity: 'LeaveApplication',
    entityId: application._id,
    details: `${status} ${
      application.leaveType ? application.leaveType.typeName : 'leave'
    } application for ${
      application.applicant ? application.applicant.name : 'employee'
    }.${trimmedRemarks ? ` Remarks: ${trimmedRemarks}` : ''}`,
  });

  return res.status(200).json({
    success: true,
    message: `Leave application ${status.toLowerCase()} successfully.`,
    data: updated,
  });
});

const deleteApplication = asyncHandler(async (req, res) => {
  const application = await LeaveApplication.findById(req.params.id)
    .populate('applicant', 'name email')
    .populate('leaveType', 'typeName');

  if (!application) {
    throw new ApiError(404, 'Leave application not found.');
  }

  const applicantId =
    application.applicant && application.applicant._id
      ? String(application.applicant._id)
      : String(application.applicant);

  if (req.user.role === 'employee') {
    if (applicantId !== String(req.user._id)) {
      await logActivity({
        req,
        user: req.user,
        action: 'ACCESS_DENIED',
        entity: 'LeaveApplication',
        entityId: application._id,
        details: `Employee attempted to delete another user's leave application (${application._id}).`,
      });
      throw new ApiError(
        403,
        'Forbidden: you can only cancel or delete your own leave applications.'
      );
    }

    if (application.status !== 'Pending') {
      throw new ApiError(
        400,
        `Cannot cancel this application because it has already been ${application.status.toLowerCase()}.`
      );
    }
  }

  if (application.documentURL) {
    removeUploadedFileIfExists(application.documentURL);
  }

  await application.deleteOne();

  const isEmployeeCancel = req.user.role === 'employee';
  await logActivity({
    req,
    user: req.user,
    action: isEmployeeCancel ? 'LEAVE_CANCELLED' : 'LEAVE_DELETED',
    entity: 'LeaveApplication',
    entityId: application._id,
    details: `${isEmployeeCancel ? 'Cancelled' : 'Deleted'} ${
      application.leaveType ? application.leaveType.typeName : 'leave'
    } application (${application._id}).`,
  });

  return res.status(200).json({
    success: true,
    message: isEmployeeCancel
      ? 'Leave application cancelled successfully.'
      : 'Leave application deleted successfully.',
    data: { _id: application._id },
  });
});

const streamApplicationDocument = asyncHandler(async (req, res) => {
  const application = await LeaveApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, 'Leave application not found.');
  }

  if (
    req.user.role === 'employee' &&
    String(application.applicant) !== String(req.user._id)
  ) {
    await logActivity({
      req,
      user: req.user,
      action: 'ACCESS_DENIED',
      entity: 'LeaveApplication',
      entityId: application._id,
      details: `Unauthorized attempt to download supporting document (${application._id}).`,
    });
    throw new ApiError(
      403,
      'Forbidden: you are not authorized to view this supporting document.'
    );
  }

  if (!application.documentURL) {
    throw new ApiError(404, 'No supporting document is attached to this application.');
  }

  const safeFilename = path.basename(application.documentURL);
  const fullPath = path.join(UPLOADS_DIR, safeFilename);

  if (!fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Supporting document file could not be found on server.');
  }

  const ext = path.extname(safeFilename).toLowerCase();
  const contentTypeMap = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
  };
  const contentType = contentTypeMap[ext] || 'application/octet-stream';
  const displayName = (application.originalDocumentName || safeFilename).replace(
    /["\r\n]/g,
    ''
  );
  const dispositionType = req.query.download === 'true' ? 'attachment' : 'inline';

  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `${dispositionType}; filename="${displayName}"`
  );

  const stream = fs.createReadStream(fullPath);
  stream.on('error', (err) => {
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Failed to stream document.',
        errors: [],
      });
    } else {
      res.end();
    }
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Document Stream Error]', err.message);
    }
  });
  return stream.pipe(res);
});

const getMyBalances = asyncHandler(async (req, res) => {
  const year = req.query.year ? parseInt(String(req.query.year), 10) : undefined;
  const balances = await getLeaveBalancesForUser(req.user._id, {
    year,
    userSex: req.user.sex,
    filterBySex: true,
  });
  return res.status(200).json({
    success: true,
    message: 'Leave balances retrieved successfully.',
    data: balances,
  });
});

module.exports = {
  listApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  reviewApplication,
  deleteApplication,
  streamApplicationDocument,
  getMyBalances,
};
