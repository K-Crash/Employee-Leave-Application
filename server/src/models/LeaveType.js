const mongoose = require('mongoose');

const leaveTypeSchema = new mongoose.Schema(
  {
    typeName: {
      type: String,
      required: [true, 'Leave type name is required.'],
      trim: true,
      minlength: [2, 'Leave type name must be at least 2 characters.'],
      maxlength: [60, 'Leave type name must not exceed 60 characters.'],
    },
    maxDaysPerYear: {
      type: Number,
      required: [true, 'Maximum days per year is required.'],
      min: [1, 'Maximum days per year must be at least 1.'],
      max: [365, 'Maximum days per year cannot exceed 365.'],
      validate: {
        validator: Number.isInteger,
        message: 'Maximum days per year must be a whole integer.',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description must not exceed 300 characters.'],
      default: '',
    },
    requiresDocument: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'leave_types',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

leaveTypeSchema.index(
  { typeName: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

const LeaveType = mongoose.model('LeaveType', leaveTypeSchema);

module.exports = LeaveType;
