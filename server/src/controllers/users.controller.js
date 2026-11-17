const validator = require('validator');
const User = require('../models/User');
const { USER_ROLES, USER_POSITIONS } = require('../models/User');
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
    isActive: Boolean(isActive),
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
    role = user.role,
    isActive = user.isActive,
    password,
  } = req.body || {};

  const isSelf = String(user._id) === String(req.user._id);
  const nextRole = String(role);
  const nextActive = Boolean(isActive);

  if (isSelf && (!nextActive || nextRole !== 'admin')) {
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

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  user.name = name.trim();
  user.department = trimmedDept || "CEIT Dean's Office";
  user.position = String(position);
  user.role = nextRole;
  user.isActive = nextActive;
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

const updateMyProfile = asyncHandler(async (req, res) => {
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
  deleteUser,
  getUserApplications,
  updateMyProfile,
};
