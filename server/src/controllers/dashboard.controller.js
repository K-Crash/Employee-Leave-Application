const User = require('../models/User');
const LeaveType = require('../models/LeaveType');
const LeaveApplication = require('../models/LeaveApplication');
const asyncHandler = require('../utils/asyncHandler');
const { toUtcMidnight } = require('../utils/dateUtils');
const { getLeaveBalancesForUser } = require('../utils/leaveBalance');
const {
  isMaternityLeaveType,
  isPaternityLeaveType,
  PATERNITY_MAX_WORKING_DAYS,
  PATERNITY_MAX_COVERED_DELIVERIES,
} = require('../utils/parentalLeave');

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
    pendingVerifications,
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
    User.find({ accountStatus: 'Pending Verification' })
      .sort({ created_at: -1 })
      .limit(25),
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
      pendingVerificationCount: pendingVerifications.length,
      pendingVerifications,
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
  const userSex = req.user.sex || null;
  const today = toUtcMidnight(new Date());

  const [
    totalApplications,
    pending,
    approved,
    rejected,
    balances,
    upcomingApproved,
    recentApplications,
    allUserApplications,
    activeLeaveTypes,
  ] = await Promise.all([
    LeaveApplication.countDocuments({ applicant: userId }),
    LeaveApplication.countDocuments({ applicant: userId, status: 'Pending' }),
    LeaveApplication.countDocuments({ applicant: userId, status: 'Approved' }),
    LeaveApplication.countDocuments({ applicant: userId, status: 'Rejected' }),
    getLeaveBalancesForUser(userId, { userSex, filterBySex: true }),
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
    LeaveApplication.find({ applicant: userId })
      .populate('leaveType', 'typeName maxDaysPerYear requiresDocument')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 }),
    LeaveType.find({ isActive: true }).lean(),
  ]);

  const maternityType = activeLeaveTypes.find((lt) => isMaternityLeaveType(lt)) || null;
  const paternityType = activeLeaveTypes.find((lt) => isPaternityLeaveType(lt)) || null;

  const maternityApplications =
    userSex === 'Female'
      ? allUserApplications.filter((a) => isMaternityLeaveType(a.leaveType))
      : [];
  const paternityApplications =
    userSex === 'Male'
      ? allUserApplications.filter((a) => isPaternityLeaveType(a.leaveType))
      : [];

  const approvedPaternityDeliveriesCount = paternityApplications.filter(
    (a) => a.status === 'Approved' && a.statutoryEligible !== false
  ).length;

  const parentalLeaveSummary = {
    sex: userSex,
    eligibleParentalType:
      userSex === 'Female'
        ? 'Maternity Leave'
        : userSex === 'Male'
        ? 'Paternity Leave'
        : null,
    maternityLeaveTypeId: userSex === 'Female' && maternityType ? maternityType._id : null,
    paternityLeaveTypeId: userSex === 'Male' && paternityType ? paternityType._id : null,
    maternityApplications,
    paternityApplications,
    paternityEntitlementDays: PATERNITY_MAX_WORKING_DAYS,
    paternityMaxCoveredDeliveries: PATERNITY_MAX_COVERED_DELIVERIES,
    approvedPaternityDeliveriesCount,
  };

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
      parentalLeaveSummary,
    },
  });
});

module.exports = {
  getAdminDashboard,
  getEmployeeDashboard,
};
