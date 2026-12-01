const validator = require('validator');
const env = require('../config/env');
const User = require('../models/User');
const { USER_SEXES } = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { validatePasswordPolicy } = require('../utils/passwordPolicy');
const { logActivity } = require('../utils/logActivity');

const ALLOWED_EMPLOYEE_POSITIONS = ['Professor', 'Instructor', 'Staff'];
const OFFICIAL_CVSU_EMAIL_DOMAIN = 'cvsu.edu.ph';
const CVSU_EMAIL_ERROR_MESSAGE =
  'Please use your official CvSU email address ending in @cvsu.edu.ph.';

function isOfficialCvsuEmail(rawEmail) {
  if (typeof rawEmail !== 'string') return false;
  const normalized = rawEmail.trim().toLowerCase();
  if (!validator.isEmail(normalized)) return false;
  const parts = normalized.split('@');
  return parts.length === 2 && parts[1] === OFFICIAL_CVSU_EMAIL_DOMAIN;
}

const register = asyncHandler(async (req, res) => {
  if (!env.allowSelfRegistration) {
    throw new ApiError(
      403,
      'Self-registration is currently disabled. Please contact the administrator.'
    );
  }

  const { name, email, password, department, position, sex } = req.body || {};
  const errors = [];

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    errors.push({
      field: 'name',
      message: 'Full name must be between 2 and 100 characters.',
    });
  }

  if (!isOfficialCvsuEmail(email)) {
    errors.push({
      field: 'email',
      message: CVSU_EMAIL_ERROR_MESSAGE,
    });
  }

  const pwdCheck = validatePasswordPolicy(password, 'password');
  if (!pwdCheck.valid) {
    errors.push(...pwdCheck.errors);
  }

  if (
    typeof department !== 'string' ||
    department.trim().length < 2 ||
    department.trim().length > 100
  ) {
    errors.push({
      field: 'department',
      message: 'Department is required (2–100 characters).',
    });
  }

  const normalizedPosition = position ? String(position).trim() : 'Instructor';
  if (!ALLOWED_EMPLOYEE_POSITIONS.includes(normalizedPosition)) {
    errors.push({
      field: 'position',
      message: 'Position must be Professor, Instructor, or Staff.',
    });
  }

  const normalizedSex = typeof sex === 'string' ? sex.trim() : '';
  if (!USER_SEXES.includes(normalizedSex)) {
    errors.push({
      field: 'sex',
      message: 'Sex is required and must be either Male or Female.',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.', [
      { field: 'email', message: 'Email address is already registered.' },
    ]);
  }

  // Explicitly force role = 'employee' (ignore any role passed in req.body)
  // Newly registered accounts start in 'Pending Verification' and cannot log in until approved by an administrator
  const newUser = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'employee',
    department: department.trim(),
    position: normalizedPosition,
    sex: normalizedSex,
    accountStatus: 'Pending Verification',
    isActive: false,
  });

  await logActivity({
    req,
    user: newUser,
    action: 'REGISTER',
    entity: 'User',
    entityId: newUser._id,
    details: `Registered new employee account (${newUser.email}, ${newUser.department}) — Pending Verification.`,
  });

  return res.status(201).json({
    success: true,
    message:
      'Your account registration has been submitted successfully. Please wait for an administrator to verify and approve your account before logging in.',
    data: newUser.toJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new ApiError(400, 'Email and password are required.', [
      { field: 'email', message: 'Valid email and password strings are required.' },
    ]);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    await logActivity({
      req,
      user: { name: normalizedEmail, role: 'guest' },
      action: 'LOGIN_FAILED',
      entity: 'User',
      details: `Failed login attempt for unknown email (${normalizedEmail}).`,
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    await logActivity({
      req,
      user,
      action: 'LOGIN_FAILED',
      entity: 'User',
      entityId: user._id,
      details: `Failed login attempt (invalid password) for ${user.email}.`,
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.accountStatus === 'Pending Verification') {
    await logActivity({
      req,
      user,
      action: 'LOGIN_FAILED',
      entity: 'User',
      entityId: user._id,
      details: `Blocked login attempt for unverified account awaiting admin approval (${user.email}).`,
    });
    throw new ApiError(
      403,
      'Your account registration is pending verification. Please wait for an administrator to verify and approve your account before logging in.'
    );
  }

  if (user.accountStatus === 'Rejected') {
    await logActivity({
      req,
      user,
      action: 'LOGIN_FAILED',
      entity: 'User',
      entityId: user._id,
      details: `Blocked login attempt for rejected account (${user.email}).`,
    });
    throw new ApiError(
      403,
      user.rejectionReason
        ? `Your account registration was rejected by the administrator. Reason: ${user.rejectionReason}`
        : 'Your account registration has been rejected by the administrator and cannot access the system.'
    );
  }

  if (!user.isActive) {
    await logActivity({
      req,
      user,
      action: 'LOGIN_FAILED',
      entity: 'User',
      entityId: user._id,
      details: `Blocked login attempt for deactivated account (${user.email}).`,
    });
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact the CEIT Dean's Office."
    );
  }

  // Regenerate session ID on login to prevent session fixation
  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      return resolve();
    });
  });

  req.session.userId = String(user._id);
  req.session.role = user.role;

  await new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      return resolve();
    });
  });

  const now = new Date();
  user.lastLoginAt = now;
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: now } });

  await logActivity({
    req,
    user,
    action: 'LOGIN_SUCCESS',
    entity: 'User',
    entityId: user._id,
    details: `${user.role === 'admin' ? 'Administrator' : 'Employee'} signed in (${user.email}).`,
  });

  return res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: user.toJSON(),
  });
});

const logout = asyncHandler(async (req, res) => {
  const actor = req.user;
  await logActivity({
    req,
    user: actor,
    action: 'LOGOUT',
    entity: 'User',
    entityId: actor ? actor._id : null,
    details: `User signed out (${actor ? actor.email : 'session'}).`,
  });

  await new Promise((resolve) => {
    req.session.destroy(() => resolve());
  });
  res.clearCookie('cvsu.leave.sid');

  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
    data: null,
  });
});

const me = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Authenticated user profile retrieved.',
    data: req.user.toJSON(),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw new ApiError(400, 'Current password is required.', [
      { field: 'currentPassword', message: 'Current password is required.' },
    ]);
  }

  const pwdCheck = validatePasswordPolicy(newPassword, 'newPassword');
  if (!pwdCheck.valid) {
    throw new ApiError(400, pwdCheck.message, pwdCheck.errors);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const isCurrentValid = await user.comparePassword(currentPassword);
  if (!isCurrentValid) {
    throw new ApiError(400, 'Current password is incorrect.', [
      { field: 'currentPassword', message: 'Current password is incorrect.' },
    ]);
  }

  user.password = newPassword;
  await user.save();

  await logActivity({
    req,
    user,
    action: 'PASSWORD_CHANGED',
    entity: 'User',
    entityId: user._id,
    details: `User changed account password (${user.email}).`,
  });

  return res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
    data: null,
  });
});

module.exports = {
  register,
  login,
  logout,
  me,
  changePassword,
};
