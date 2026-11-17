const User = require('../models/User');
const LeaveApplication = require('../models/LeaveApplication');
const asyncHandler = require('../utils/asyncHandler');
const { toUtcMidnight } = require('../utils/dateUtils');
const { getLeaveBalancesForUser } = require('../utils/leaveBalance');

const getAdminDashboard = asyncHandler(async (_req, res) => {
  const today = toUtcMidnight(new Date());
  const endOfToday = new Date(today.getTime());
  endOfToday.setUTCHours(23, 59, 59, 999);

  const [
    totalEmployees,
    totalApplications,
    pending,
    approved,
    rejected,
    onLeaveToday,
    byLeaveTypeAgg,
    recentPending,
  ] = await Promise.all([
    User.countDocuments({ role: 'employee', isActive: true }),
    LeaveApplication.countDocuments({}),
    LeaveApplication.countDocuments({ status: 'Pending' }),
    LeaveApplication.countDocuments({ status: 'Approved' }),
    LeaveApplication.countDocuments({ status: 'Rejected' }),
    LeaveApplication.countDocuments({
      status: 'Approved',
      startDate: { $lte: endOfToday },
      endDate: { $gte: today },
    }),
    LeaveApplication.aggregate([
      {
        $lookup: {
          from: 'leave_types',
          localField: 'leaveType',
          foreignField: '_id',
          as: 'leaveTypeDoc',
        },
      },
      { $unwind: { path: '$leaveTypeDoc', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$leaveType',
          typeName: { $first: '$leaveTypeDoc.typeName' },
          count: { $sum: 1 },
          totalDays: { $sum: '$numberOfDays' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    LeaveApplication.find({ status: 'Pending' })
      .populate('applicant', 'name email department position')
      .populate('leaveType', 'typeName maxDaysPerYear')
      .sort({ createdAt: 1 })
      .limit(5),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Admin dashboard metrics retrieved.',
    data: {
      totalEmployees,
      totalApplications,
      pending,
      approved,
      rejected,
      onLeaveToday,
      applicationsByLeaveType: byLeaveTypeAgg.map((item) => ({
        leaveTypeId: item._id,
        typeName: item.typeName || 'Unknown Leave Type',
        count: item.count,
        totalDays: item.totalDays,
      })),
      recentPending,
    },
  });
});

const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const today = toUtcMidnight(new Date());

  const [
    totalApplications,
    pending,
    approved,
    rejected,
    balances,
    upcomingApproved,
    recentApplications,
  ] = await Promise.all([
    LeaveApplication.countDocuments({ applicant: userId }),
    LeaveApplication.countDocuments({ applicant: userId, status: 'Pending' }),
    LeaveApplication.countDocuments({ applicant: userId, status: 'Approved' }),
    LeaveApplication.countDocuments({ applicant: userId, status: 'Rejected' }),
    getLeaveBalancesForUser(userId),
    LeaveApplication.find({
      applicant: userId,
      status: 'Approved',
      endDate: { $gte: today },
    })
      .populate('leaveType', 'typeName')
      .sort({ startDate: 1 })
      .limit(3),
    LeaveApplication.find({ applicant: userId })
      .populate('leaveType', 'typeName maxDaysPerYear')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Employee dashboard metrics retrieved.',
    data: {
      counts: {
        total: totalApplications,
        pending,
        approved,
        rejected,
      },
      balances,
      upcomingApproved,
      recentApplications,
    },
  });
});

module.exports = {
  getAdminDashboard,
  getEmployeeDashboard,
};
