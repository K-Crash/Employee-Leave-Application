const mongoose = require('mongoose');
const LeaveType = require('../models/LeaveType');
const LeaveApplication = require('../models/LeaveApplication');
const { isLeaveTypeAllowedForSex } = require('./parentalLeave');

function getYearBoundsUtc(year) {
  const targetYear = Number(year) || new Date().getUTCFullYear();
  const startOfYear = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0));
  const endOfYear = new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999));
  return { year: targetYear, startOfYear, endOfYear };
}

/**
 * Calculates per-leave-type balances for a user in a given calendar year.
 * - usedDays: sum of numberOfDays for Approved applications starting in that year
 * - pendingDays: sum of numberOfDays for Pending applications starting in that year
 * - remainingDays: maxDaysPerYear - usedDays (official remaining balance after approvals)
 * - availableDays: maxDaysPerYear - usedDays - pendingDays (used during submission check to prevent over-requesting)
 */
async function getLeaveBalancesForUser(
  userId,
  {
    year,
    excludeApplicationId = null,
    includeInactiveTypes = false,
    userSex,
    filterBySex = false,
  } = {}
) {
  const { year: targetYear, startOfYear, endOfYear } = getYearBoundsUtc(year);
  const typeFilter = includeInactiveTypes ? {} : { isActive: true };
  let leaveTypes = await LeaveType.find(typeFilter).sort({ typeName: 1 }).lean();
  if (filterBySex) {
    leaveTypes = leaveTypes.filter((lt) => isLeaveTypeAllowedForSex(lt, userSex));
  }

  const appFilter = {
    applicant: new mongoose.Types.ObjectId(String(userId)),
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $gte: startOfYear, $lte: endOfYear },
  };

  if (excludeApplicationId && mongoose.Types.ObjectId.isValid(String(excludeApplicationId))) {
    appFilter._id = { $ne: new mongoose.Types.ObjectId(String(excludeApplicationId)) };
  }

  const applications = await LeaveApplication.find(appFilter)
    .select('leaveType status numberOfDays')
    .lean();

  const usageByType = new Map();
  for (const app of applications) {
    const key = String(app.leaveType);
    if (!usageByType.has(key)) {
      usageByType.set(key, { usedDays: 0, pendingDays: 0 });
    }
    const bucket = usageByType.get(key);
    if (app.status === 'Approved') {
      bucket.usedDays += Number(app.numberOfDays) || 0;
    } else if (app.status === 'Pending') {
      bucket.pendingDays += Number(app.numberOfDays) || 0;
    }
  }

  return leaveTypes.map((lt) => {
    const key = String(lt._id);
    const usage = usageByType.get(key) || { usedDays: 0, pendingDays: 0 };
    const remainingDays = Math.max(0, lt.maxDaysPerYear - usage.usedDays);
    const availableDays = Math.max(
      0,
      lt.maxDaysPerYear - usage.usedDays - usage.pendingDays
    );

    return {
      leaveTypeId: lt._id,
      typeName: lt.typeName,
      description: lt.description,
      requiresDocument: lt.requiresDocument,
      isActive: lt.isActive,
      year: targetYear,
      maxDaysPerYear: lt.maxDaysPerYear,
      usedDays: usage.usedDays,
      pendingDays: usage.pendingDays,
      remainingDays,
      availableDays,
    };
  });
}

/**
 * Checks if a specific leave request fits within the user's annual balance for that leaveType.
 * On submission/edit (mode = 'submit'), checks against (maxDaysPerYear - usedDays - pendingDays).
 * On admin approval (mode = 'approve'), checks against (maxDaysPerYear - usedDays).
 */
async function checkLeaveBalanceForRequest({
  userId,
  leaveTypeId,
  startDate,
  requestedDays,
  excludeApplicationId = null,
  mode = 'submit',
}) {
  const year = new Date(startDate).getUTCFullYear();
  const balances = await getLeaveBalancesForUser(userId, {
    year,
    excludeApplicationId,
    includeInactiveTypes: true,
  });

  const item = balances.find((b) => String(b.leaveTypeId) === String(leaveTypeId));
  if (!item) {
    return { allowed: false, reason: 'Leave type not found.', balance: null };
  }

  const limitToCompare = mode === 'approve' ? item.remainingDays : item.availableDays;
  if (requestedDays > limitToCompare) {
    return {
      allowed: false,
      reason:
        mode === 'approve'
          ? `Approving ${requestedDays} working day(s) would exceed the employee's remaining ${item.typeName} balance (${item.remainingDays} day(s) left out of ${item.maxDaysPerYear} for ${year}).`
          : `Requested ${requestedDays} working day(s) exceeds your available ${item.typeName} balance (${item.availableDays} day(s) available; ${item.usedDays} used, ${item.pendingDays} pending out of ${item.maxDaysPerYear} for ${year}).`,
      balance: item,
    };
  }

  return { allowed: true, reason: '', balance: item };
}

/**
 * Finds any overlapping Pending or Approved application for the same applicant.
 */
async function findOverlappingApplication({
  userId,
  startDate,
  endDate,
  excludeApplicationId = null,
}) {
  const filter = {
    applicant: new mongoose.Types.ObjectId(String(userId)),
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  };

  if (excludeApplicationId && mongoose.Types.ObjectId.isValid(String(excludeApplicationId))) {
    filter._id = { $ne: new mongoose.Types.ObjectId(String(excludeApplicationId)) };
  }

  return LeaveApplication.findOne(filter).populate('leaveType', 'typeName').lean();
}

module.exports = {
  getYearBoundsUtc,
  getLeaveBalancesForUser,
  checkLeaveBalanceForRequest,
  findOverlappingApplication,
};
