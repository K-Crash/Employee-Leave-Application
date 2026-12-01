const mongoose = require('mongoose');

const ACTIVITY_ACTIONS = [
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'LOGOUT',
  'REGISTER',
  'PASSWORD_CHANGED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DELETED',
  'ACCOUNT_APPROVED',
  'ACCOUNT_REJECTED',
  'LEAVE_SUBMITTED',
  'LEAVE_UPDATED',
  'LEAVE_CANCELLED',
  'LEAVE_DELETED',
  'LEAVE_APPROVED',
  'LEAVE_REJECTED',
  'LEAVETYPE_CREATED',
  'LEAVETYPE_UPDATED',
  'LEAVETYPE_DELETED',
  'REPORT_GENERATED',
  'ACCESS_DENIED',
];

const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    userName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Anonymous',
    },
    role: {
      type: String,
      trim: true,
      maxlength: 30,
      default: 'guest',
    },
    action: {
      type: String,
      required: true,
      enum: ACTIVITY_ACTIONS,
      index: true,
    },
    entity: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    ip: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
  },
  {
    collection: 'activity_logs',
    timestamps: { createdAt: 'createdAt', updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;
module.exports.ACTIVITY_ACTIONS = ACTIVITY_ACTIONS;
