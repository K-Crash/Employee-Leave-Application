const LeaveType = require('../models/LeaveType');
const LeaveApplication = require('../models/LeaveApplication');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/logActivity');
const { isLeaveTypeAllowedForSex } = require('../utils/parentalLeave');

const listLeaveTypes = asyncHandler(async (req, res) => {
  const showAll = req.user.role === 'admin' && req.query.all === 'true';
  const filter = showAll ? {} : { isActive: true };

  let items = await LeaveType.find(filter).sort({ typeName: 1 });
  if (req.user.role === 'employee') {
    items = items.filter((lt) => isLeaveTypeAllowedForSex(lt, req.user.sex));
  }
  return res.status(200).json({
    success: true,
    message: 'Leave types retrieved successfully.',
    data: items,
  });
});

const getLeaveTypeById = asyncHandler(async (req, res) => {
  const item = await LeaveType.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Leave type not found.');
  }
  if (req.user.role === 'employee' && !item.isActive) {
    throw new ApiError(404, 'Leave type not found.');
  }
  return res.status(200).json({
    success: true,
    message: 'Leave type retrieved successfully.',
    data: item,
  });
});

const createLeaveType = asyncHandler(async (req, res) => {
  const {
    typeName,
    maxDaysPerYear,
    description = '',
    requiresDocument = false,
    isActive = true,
  } = req.body || {};

  const errors = [];
  const trimmedName = typeof typeName === 'string' ? typeName.trim() : '';
  if (trimmedName.length < 2 || trimmedName.length > 60) {
    errors.push({
      field: 'typeName',
      message: 'Leave type name must be between 2 and 60 characters.',
    });
  }

  const parsedDays = Number(maxDaysPerYear);
  if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
    errors.push({
      field: 'maxDaysPerYear',
      message: 'Max days per year must be an integer between 1 and 365.',
    });
  }

  if (typeof description === 'string' && description.trim().length > 300) {
    errors.push({
      field: 'description',
      message: 'Description must not exceed 300 characters.',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  const existing = await LeaveType.findOne({ typeName: trimmedName }).collation({
    locale: 'en',
    strength: 2,
  });
  if (existing) {
    throw new ApiError(409, 'A leave type with that name already exists.', [
      { field: 'typeName', message: 'Leave type name must be unique.' },
    ]);
  }

  const created = await LeaveType.create({
    typeName: trimmedName,
    maxDaysPerYear: parsedDays,
    description: typeof description === 'string' ? description.trim() : '',
    requiresDocument: Boolean(requiresDocument),
    isActive: Boolean(isActive),
  });

  await logActivity({
    req,
    user: req.user,
    action: 'LEAVETYPE_CREATED',
    entity: 'LeaveType',
    entityId: created._id,
    details: `Created leave type "${created.typeName}" (${created.maxDaysPerYear} days/year).`,
  });

  return res.status(201).json({
    success: true,
    message: 'Leave type created successfully.',
    data: created,
  });
});

const updateLeaveType = asyncHandler(async (req, res) => {
  const item = await LeaveType.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Leave type not found.');
  }

  const {
    typeName = item.typeName,
    maxDaysPerYear = item.maxDaysPerYear,
    description = item.description,
    requiresDocument = item.requiresDocument,
    isActive = item.isActive,
  } = req.body || {};

  const errors = [];
  const trimmedName = typeof typeName === 'string' ? typeName.trim() : '';
  if (trimmedName.length < 2 || trimmedName.length > 60) {
    errors.push({
      field: 'typeName',
      message: 'Leave type name must be between 2 and 60 characters.',
    });
  }

  const parsedDays = Number(maxDaysPerYear);
  if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
    errors.push({
      field: 'maxDaysPerYear',
      message: 'Max days per year must be an integer between 1 and 365.',
    });
  }

  if (typeof description === 'string' && description.trim().length > 300) {
    errors.push({
      field: 'description',
      message: 'Description must not exceed 300 characters.',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  const duplicate = await LeaveType.findOne({
    typeName: trimmedName,
    _id: { $ne: item._id },
  }).collation({ locale: 'en', strength: 2 });

  if (duplicate) {
    throw new ApiError(409, 'Another leave type with that name already exists.', [
      { field: 'typeName', message: 'Leave type name must be unique.' },
    ]);
  }

  item.typeName = trimmedName;
  item.maxDaysPerYear = parsedDays;
  item.description = typeof description === 'string' ? description.trim() : '';
  item.requiresDocument = Boolean(requiresDocument);
  item.isActive = Boolean(isActive);

  await item.save();

  await logActivity({
    req,
    user: req.user,
    action: 'LEAVETYPE_UPDATED',
    entity: 'LeaveType',
    entityId: item._id,
    details: `Updated leave type "${item.typeName}" (${item.maxDaysPerYear} days/year, active=${item.isActive}).`,
  });

  return res.status(200).json({
    success: true,
    message: 'Leave type updated successfully.',
    data: item,
  });
});

const deleteLeaveType = asyncHandler(async (req, res) => {
  const item = await LeaveType.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Leave type not found.');
  }

  const refCount = await LeaveApplication.countDocuments({ leaveType: item._id });
  if (refCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete "${item.typeName}" because ${refCount} leave application(s) reference it. Please deactivate it instead.`
    );
  }

  await item.deleteOne();

  await logActivity({
    req,
    user: req.user,
    action: 'LEAVETYPE_DELETED',
    entity: 'LeaveType',
    entityId: item._id,
    details: `Deleted leave type "${item.typeName}".`,
  });

  return res.status(200).json({
    success: true,
    message: 'Leave type deleted successfully.',
    data: { _id: item._id },
  });
});

module.exports = {
  listLeaveTypes,
  getLeaveTypeById,
  createLeaveType,
  updateLeaveType,
  deleteLeaveType,
};
