const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const USER_ROLES = ['employee', 'admin'];
const USER_POSITIONS = ['Professor', 'Instructor', 'Staff', 'Administrator'];
const USER_SEXES = ['Male', 'Female'];
const ACCOUNT_STATUSES = ['Pending Verification', 'Approved', 'Rejected'];
const CEIT_DEPARTMENTS = [
  'Department of Agriculture and Food Engineering (DAFE)',
  'Department of Civil Engineering (DCEA)',
  'Department of Computer, Electronics, and Electrical Engineering (DCEEE)',
  'Department of Industrial Engineering and Technology (DIET)',
  'Department of Information Technology (DIT)',
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [100, 'Name must not exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      validate: {
        validator: (val) => validator.isEmail(String(val || '')),
        message: 'Please provide a valid email address.',
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be either employee or admin.',
      },
      default: 'employee',
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department must not exceed 100 characters.'],
      required: [
        function isDepartmentRequired() {
          return this.role === 'employee';
        },
        'Department is required for employee accounts.',
      ],
      default: "CEIT Dean's Office",
    },
    position: {
      type: String,
      enum: {
        values: USER_POSITIONS,
        message: 'Position must be Professor, Instructor, Staff, or Administrator.',
      },
      default: 'Instructor',
    },
    sex: {
      type: String,
      enum: {
        values: ['Male', 'Female', null],
        message: 'Sex must be either Male or Female.',
      },
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    accountStatus: {
      type: String,
      enum: {
        values: ACCOUNT_STATUSES,
        message:
          'Account status must be Pending Verification, Approved, or Rejected.',
      },
      default: 'Approved',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason must not exceed 500 characters.'],
      default: '',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'users',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPasswordIfModified(next) {
  if (!this.isModified('password')) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (err) {
    return next(err);
  }
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!candidatePassword || !this.password) return false;
  return bcrypt.compare(String(candidatePassword), this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.USER_ROLES = USER_ROLES;
module.exports.USER_POSITIONS = USER_POSITIONS;
module.exports.USER_SEXES = USER_SEXES;
module.exports.ACCOUNT_STATUSES = ACCOUNT_STATUSES;
module.exports.CEIT_DEPARTMENTS = CEIT_DEPARTMENTS;
