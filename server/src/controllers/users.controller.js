const validator = require('validator');
const User = require('../models/User');
const {
  USER_ROLES,
  USER_POSITIONS,
  USER_SEXES,
  ACCOUNT_STATUSES,
} = require('../models/User');
const LeaveApplication = require('../models/LeaveApplication');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { validatePasswordPolicy } = require('../utils/passwordPolicy');
const { escapeRegex } = require('../utils/dateUtils');
const { getLeaveBalancesForUser } = require('../utils/leaveBalance');
const { logActivity } = require('../utils/logActivity');

const listUsers = asyncHandler(async (req, res) => {
  const {
    role,
    department,
    isActive,
    accountStatus,
    q,
    page = '1',
    limit = '10',
  } = req.query;

  const filter = {};
  if (role && USER_ROLES.includes(String(role))) {
    filter.role = String(role);
  }
  if (department && String(department).trim()) {
    filter.department = String(department).trim();
  }
  if (isActive === 'true' || isActive === 'false') {
    filter.isActive = isActive === 'true';
  }
  if (accountStatus && ACCOUNT_STATUSES.includes(String(accountStatus))) {
    filter.accountStatus = String(accountStatus);
  }
  if (q && String(q).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { department: safeRegex },
      { position: safeRegex },
    ];
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));

  const [total, items] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ created_at: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limitNum));

  return res.status(200).json({
    success: true,
    message: 'Users retrieved successfully.',
    data: items,
    page: pageNum,
    limit: limitNum,
    total,
    totalPages,
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const [statusCounts, balances] = await Promise.all([
    LeaveApplication.aggregate([
      { $match: { applicant: user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    getLeaveBalancesForUser(user._id),
  ]);

  const counts = { total: 0, Pending: 0, Approved: 0, Rejected: 0 };
  for (const row of statusCounts) {
    if (counts[row._id] !== undefined) {
      counts[row._id] = row.count;
      counts.total += row.count;
    }
  }

  return res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully.',
    data: {
      ...user.toJSON(),
      applicationCounts: counts,
      leaveBalances: balances,
    },
  });
});

const createUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role = 'employee',
    department,
    position = 'Instructor',
    sex,
    isActive = true,
  } = req.body || {};

  const errors = [];
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    errors.push({
      field: 'name',
      message: 'Full name must be between 2 and 100 characters.',
    });
  }

  if (typeof email !== 'string' || !validator.isEmail(email.trim())) {
    errors.push({
      field: 'email',
      message: 'Please provide a valid email address.',
    });
  }

  const pwdCheck = validatePasswordPolicy(password, 'password');
  if (!pwdCheck.valid) {
    errors.push(...pwdCheck.errors);
  }

  if (!USER_ROLES.includes(String(role))) {
    errors.push({
      field: 'role',
      message: 'Role must be either employee or admin.',
    });
  }

  const trimmedDept = typeof department === 'string' ? department.trim() : '';
  if (role === 'employee' && (trimmedDept.length < 2 || trimmedDept.length > 100)) {
    errors.push({
      field: 'department',
      message: 'Department is required for employee accounts (2–100 characters).',
    });
  }

  if (!USER_POSITIONS.includes(String(position))) {
    errors.push({
      field: 'position',
      message: 'Position must be Professor, Instructor, Staff, or Administrator.',
    });
  }

  let normalizedSex = null;
  if (sex !== undefined && sex !== null && String(sex).trim() !== '') {
    const trimmedSex = String(sex).trim();
    if (!USER_SEXES.includes(trimmedSex)) {
      errors.push({
        field: 'sex',
        message: 'Sex must be either Male or Female.',
      });
    } else {
      normalizedSex = trimmedSex;
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.', [
      { field: 'email', message: 'Email address is already in use.' },
    ]);
  }

  const created = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: String(role),
    department: trimmedDept || "CEIT Dean's Office",
    position: String(position),
    sex: normalizedSex,
    accountStatus: 'Approved',
    isActive: Boolean(isActive),
    verifiedBy: req.user._id,
    verifiedAt: new Date(),
  });

  await logActivity({
    req,
    user: req.user,
    action: 'USER_CREATED',
    entity: 'User',
    entityId: created._id,
    details: `Created ${created.role} account for ${created.name} (${created.email}).`,
  });

  return res.status(201).json({
    success: true,
    message: 'Employee account created successfully.',
    data: created.toJSON(),
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const {
    name = user.name,
    department = user.department,
    position = user.position,
    sex = user.sex,
    role = user.role,
    isActive = user.isActive,
    accountStatus = user.accountStatus || 'Approved',
    rejectionReason = user.rejectionReason || '',
    password,
  } = req.body || {};

  const isSelf = String(user._id) === String(req.user._id);
  const nextRole = String(role);
  const nextStatus = ACCOUNT_STATUSES.includes(String(accountStatus))
    ? String(accountStatus)
    : user.accountStatus || 'Approved';
  const nextActive =
    nextStatus === 'Approved' ? Boolean(isActive) : false;

  if (isSelf && (!nextActive || nextRole !== 'admin' || nextStatus !== 'Approved')) {
    throw new ApiError(
      400,
      'You cannot deactivate or demote your own administrator account.'
    );
  }

  // Prevent deactivating or demoting the last active admin
  if (user.role === 'admin' && (!nextActive || nextRole !== 'admin')) {
    const otherActiveAdmins = await User.countDocuments({
      role: 'admin',
      isActive: true,
      _id: { $ne: user._id },
    });
    if (otherActiveAdmins === 0) {
      throw new ApiError(
        400,
        'Cannot deactivate or demote the last active administrator account.'
      );
    }
  }

  const errors = [];
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    errors.push({
      field: 'name',
      message: 'Full name must be between 2 and 100 characters.',
    });
  }
  if (!USER_ROLES.includes(nextRole)) {
    errors.push({ field: 'role', message: 'Invalid role.' });
  }
  if (!USER_POSITIONS.includes(String(position))) {
    errors.push({ field: 'position', message: 'Invalid position.' });
  }
  const trimmedDept = typeof department === 'string' ? department.trim() : '';
  if (nextRole === 'employee' && (trimmedDept.length < 2 || trimmedDept.length > 100)) {
    errors.push({
      field: 'department',
      message: 'Department is required for employee accounts.',
    });
  }

  if (password !== undefined && String(password).length > 0) {
    const pwdCheck = validatePasswordPolicy(String(password), 'password');
    if (!pwdCheck.valid) {
      errors.push(...pwdCheck.errors);
    }
  }

  let nextSex = user.sex || null;
  if (sex === null || sex === '') {
    nextSex = null;
  } else if (sex !== undefined) {
    const trimmedSex = String(sex).trim();
    if (!USER_SEXES.includes(trimmedSex)) {
      errors.push({
        field: 'sex',
        message: 'Sex must be either Male or Female.',
      });
    } else {
      nextSex = trimmedSex;
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  user.name = name.trim();
  user.department = trimmedDept || "CEIT Dean's Office";
  user.position = String(position);
  user.sex = nextSex;
  user.role = nextRole;
  user.accountStatus = nextStatus;
  user.isActive = nextActive;
  if (typeof rejectionReason === 'string') {
    user.rejectionReason =
      nextStatus === 'Rejected' ? rejectionReason.trim().slice(0, 500) : '';
  }
  if (password !== undefined && String(password).length > 0) {
    user.password = String(password);
  }

  await user.save();

  await logActivity({
    req,
    user: req.user,
    action: 'USER_UPDATED',
    entity: 'User',
    entityId: user._id,
    details: `Updated user ${user.name} (${user.email}, role=${user.role}, active=${user.isActive}).`,
  });

  return res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    data: user.toJSON(),
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot delete your own account.');
  }

  if (user.role === 'admin') {
    const otherAdmins = await User.countDocuments({
      role: 'admin',
      isActive: true,
      _id: { $ne: user._id },
    });
    if (otherAdmins === 0) {
      throw new ApiError(400, 'Cannot delete the last active administrator.');
    }
  }

  const appCount = await LeaveApplication.countDocuments({ applicant: user._id });
  if (appCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete ${user.name} because they have ${appCount} leave application(s) on record. Please deactivate the account instead.`
    );
  }

  await user.deleteOne();

  await logActivity({
    req,
    user: req.user,
    action: 'USER_DELETED',
    entity: 'User',
    entityId: user._id,
    details: `Deleted user account ${user.name} (${user.email}).`,
  });

  return res.status(200).json({
    success: true,
    message: 'User account deleted successfully.',
    data: { _id: user._id },
  });
});

const getUserApplications = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const applications = await LeaveApplication.find({ applicant: user._id })
    .populate('leaveType', 'typeName maxDaysPerYear requiresDocument')
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    message: 'Employee leave history retrieved.',
    data: applications,
  });
});

const verifyUserAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(
      400,
      'You cannot modify the verification status of your own administrator account.'
    );
  }

  const rawStatus = req.body?.accountStatus || req.body?.status;
  const targetStatus = rawStatus ? String(rawStatus).trim() : '';
  if (!['Approved', 'Rejected'].includes(targetStatus)) {
    throw new ApiError(
      400,
      'Verification status must be either Approved or Rejected.',
      [
        {
          field: 'accountStatus',
          message: 'Account status must be Approved or Rejected.',
        },
      ]
    );
  }

  const trimmedReason =
    typeof req.body?.rejectionReason === 'string'
      ? req.body.rejectionReason.trim().slice(0, 500)
      : '';

  user.accountStatus = targetStatus;
  user.isActive = targetStatus === 'Approved';
  user.rejectionReason = targetStatus === 'Rejected' ? trimmedReason : '';
  user.verifiedBy = req.user._id;
  user.verifiedAt = new Date();

  await user.save();

  await logActivity({
    req,
    user: req.user,
    action: targetStatus === 'Approved' ? 'ACCOUNT_APPROVED' : 'ACCOUNT_REJECTED',
    entity: 'User',
    entityId: user._id,
    details: `${targetStatus} account registration for ${user.name} (${user.email}, ${user.department}).${
      trimmedReason ? ` Reason: ${trimmedReason}` : ''
    }`,
  });

  return res.status(200).json({
    success: true,
    message:
      targetStatus === 'Approved'
        ? `Account for ${user.name} has been verified and approved.`
        : `Account registration for ${user.name} has been rejected.`,
    data: user.toJSON(),
  });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    await logActivity({
      req,
      user: req.user,
      action: 'ACCESS_DENIED',
      entity: 'User',
      entityId: req.user ? req.user._id : null,
      details: 'Employee attempted to modify restricted profile fields.',
    });
    throw new ApiError(
      403,
      'Forbidden: employee profile details are read-only and can only be modified by an administrator.'
    );
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  // Permitted details only: name, department, position (email, role, isActive are immutable here)
  const {
    name = user.name,
    department = user.department,
    position = user.position,
  } = req.body || {};

  const errors = [];
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    errors.push({
      field: 'name',
      message: 'Full name must be between 2 and 100 characters.',
    });
  }

  const trimmedDept = typeof department === 'string' ? department.trim() : '';
  if (trimmedDept.length < 2 || trimmedDept.length > 100) {
    errors.push({
      field: 'department',
      message: 'Department must be between 2 and 100 characters.',
    });
  }

  if (!USER_POSITIONS.includes(String(position))) {
    errors.push({
      field: 'position',
      message: 'Invalid position selected.',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  user.name = name.trim();
  user.department = trimmedDept;
  user.position = String(position);
  await user.save();

  await logActivity({
    req,
    user,
    action: 'USER_UPDATED',
    entity: 'User',
    entityId: user._id,
    details: `Updated own profile details (${user.name}, ${user.department}, ${user.position}).`,
  });

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: user.toJSON(),
  });
});

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  verifyUserAccount,
  deleteUser,
  getUserApplications,
  updateMyProfile,
};
