const mongoose = require('mongoose');
const { calculateWorkingDays } = require('../utils/dateUtils');
const { calculateCalendarDays } = require('../utils/parentalLeave');

const APPLICATION_STATUSES = ['Pending', 'Approved', 'Rejected'];

const leaveApplicationSchema = new mongoose.Schema(
  {
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Applicant is required.'],
      index: true,
    },
    leaveType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeaveType',
      required: [true, 'Leave type is required.'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required.'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required.'],
      validate: {
        validator(value) {
          if (!this.startDate || !value) return false;
          return value.getTime() >= this.startDate.getTime();
        },
        message: 'End date must be on or after the start date.',
      },
    },
    reason: {
      type: String,
      required: [true, 'Reason for leave is required.'],
      trim: true,
      minlength: [10, 'Reason must be at least 10 characters long.'],
      maxlength: [500, 'Reason must not exceed 500 characters.'],
    },
    documentURL: {
      type: String,
      trim: true,
      default: '',
    },
    originalDocumentName: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: 'Status must be Pending, Approved, or Rejected.',
      },
      default: 'Pending',
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: [500, 'Admin remarks must not exceed 500 characters.'],
      default: '',
      validate: {
        validator(val) {
          if (this.status === 'Rejected') {
            return Boolean(val && String(val).trim().length > 0);
          }
          return true;
        },
        message: 'Admin remarks are required when rejecting a leave application.',
      },
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    numberOfDays: {
      type: Number,
      min: [1, 'Leave application must cover at least 1 day.'],
      required: true,
    },
    durationUnit: {
      type: String,
      enum: ['working', 'calendar'],
      default: 'working',
    },
    compensationType: {
      type: String,
      enum: ['Full Pay', 'Without Pay'],
      default: 'Full Pay',
    },
    parentalCategory: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    expectedDeliveryDate: {
      type: Date,
      default: null,
    },
    actualDeliveryDate: {
      type: Date,
      default: null,
    },
    statutoryEligible: {
      type: Boolean,
      default: true,
    },
    eligibilityClassification: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    eligibilityIssues: {
      type: [String],
      default: [],
    },
    maternityDetails: {
      isSoloParent: { type: Boolean, default: false },
      hasSoloParentId: { type: Boolean, default: false },
      soloParentIdNumber: { type: String, trim: true, default: '' },
      extensionNoticeProvided: { type: Boolean, default: false },
      allocationEnabled: { type: Boolean, default: false },
      allocationDays: { type: Number, default: 0 },
      allocationRecipientType: { type: String, trim: true, default: '' },
      allocationRecipientName: { type: String, trim: true, default: '' },
      allocationRecipientRelationship: { type: String, trim: true, default: '' },
      allocationMotherConsent: { type: Boolean, default: false },
      allocationFatherEmployedAndCohabiting: { type: Boolean, default: false },
    },
    paternityDetails: {
      civilStatus: { type: String, trim: true, default: '' },
      isLegallyMarried: { type: Boolean, default: false },
      spouseName: { type: String, trim: true, default: '' },
      isCohabitingWithSpouse: { type: Boolean, default: false },
      deliveryType: { type: String, trim: true, default: '' },
      previousDeliveriesCovered: { type: Number, default: 0 },
    },
  },
  {
    collection: 'leave_applications',
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

leaveApplicationSchema.pre('validate', function computeLeaveDuration(next) {
  if (this.startDate && this.endDate) {
    const days =
      this.durationUnit === 'calendar'
        ? calculateCalendarDays(this.startDate, this.endDate)
        : calculateWorkingDays(this.startDate, this.endDate);
    if (days > 0) {
      this.numberOfDays = days;
    }
  }
  next();
});

leaveApplicationSchema.index({ applicant: 1, createdAt: -1 });
leaveApplicationSchema.index({ status: 1, createdAt: -1 });
leaveApplicationSchema.index({ startDate: 1, endDate: 1 });

const LeaveApplication = mongoose.model('LeaveApplication', leaveApplicationSchema);

module.exports = LeaveApplication;
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
