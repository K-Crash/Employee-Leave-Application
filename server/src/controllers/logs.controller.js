const mongoose = require('mongoose');
const ActivityLog = require('../models/ActivityLog');
const { ACTIVITY_ACTIONS } = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');
const { toUtcMidnight, escapeRegex } = require('../utils/dateUtils');

const listActivityLogs = asyncHandler(async (req, res) => {
  const {
    action,
    user,
    from,
    to,
    q,
    page = '1',
    limit = '20',
  } = req.query;

  const filter = {};

  if (action && ACTIVITY_ACTIONS.includes(String(action))) {
    filter.action = String(action);
  }

  if (user && mongoose.Types.ObjectId.isValid(String(user))) {
    filter.user = new mongoose.Types.ObjectId(String(user));
  }

  if (from) {
    const fromDate = toUtcMidnight(String(from));
    if (fromDate) {
      filter.createdAt = { ...(filter.createdAt || {}), $gte: fromDate };
    }
  }

  if (to) {
    const toDate = toUtcMidnight(String(to));
    if (toDate) {
      const endOfDay = new Date(toDate.getTime());
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.createdAt = { ...(filter.createdAt || {}), $lte: endOfDay };
    }
  }

  if (q && String(q).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ userName: safeRegex }, { details: safeRegex }, { entity: safeRegex }];
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));

  const [total, items] = await Promise.all([
    ActivityLog.countDocuments(filter),
    ActivityLog.find(filter)
      .populate('user', 'name email role department')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limitNum));

  return res.status(200).json({
    success: true,
    message: 'Activity logs retrieved successfully.',
    data: items,
    actions: ACTIVITY_ACTIONS,
    page: pageNum,
    limit: limitNum,
    total,
    totalPages,
  });
});

module.exports = {
  listActivityLogs,
};
