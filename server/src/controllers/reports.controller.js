const mongoose = require('mongoose');
const LeaveApplication = require('../models/LeaveApplication');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { toUtcMidnight } = require('../utils/dateUtils');
const { logActivity } = require('../utils/logActivity');

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateYmd(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

const getLeaveReport = asyncHandler(async (req, res) => {
  const {
    from,
    to,
    status,
    leaveType,
    department,
    employee,
    format,
  } = req.query;

  const filter = {};

  if (status && ['Pending', 'Approved', 'Rejected'].includes(String(status))) {
    filter.status = String(status);
  }

  if (leaveType && mongoose.Types.ObjectId.isValid(String(leaveType))) {
    filter.leaveType = new mongoose.Types.ObjectId(String(leaveType));
  }

  if (employee && mongoose.Types.ObjectId.isValid(String(employee))) {
    filter.applicant = new mongoose.Types.ObjectId(String(employee));
  }

  if (from) {
    const fromDate = toUtcMidnight(String(from));
    if (fromDate) {
      filter.startDate = { ...(filter.startDate || {}), $gte: fromDate };
    }
  }

  if (to) {
    const toDate = toUtcMidnight(String(to));
    if (toDate) {
      const endOfDay = new Date(toDate.getTime());
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.endDate = { ...(filter.endDate || {}), $lte: endOfDay };
    }
  }

  if (department && String(department).trim()) {
    const deptUsers = await User.find({ department: String(department).trim() })
      .select('_id')
      .lean();
    const deptIds = deptUsers.map((u) => u._id);
    if (filter.applicant) {
      const match = deptIds.some((id) => String(id) === String(filter.applicant));
      filter.applicant = match ? filter.applicant : { $in: [] };
    } else {
      filter.applicant = { $in: deptIds };
    }
  }

  const rows = await LeaveApplication.find(filter)
    .populate('applicant', 'name email department position')
    .populate('leaveType', 'typeName maxDaysPerYear')
    .populate('reviewedBy', 'name email')
    .sort({ startDate: -1, createdAt: -1 })
    .lean();

  const summary = {
    totalApplications: rows.length,
    totalWorkingDays: 0,
    byStatus: {
      Pending: 0,
      Approved: 0,
      Rejected: 0,
    },
    byLeaveType: [],
    byEmployee: [],
  };

  const leaveTypeMap = new Map();
  const employeeMap = new Map();

  for (const row of rows) {
    const days = Number(row.numberOfDays) || 0;
    summary.totalWorkingDays += days;

    if (summary.byStatus[row.status] !== undefined) {
      summary.byStatus[row.status] += 1;
    }

    const typeName =
      row.leaveType && row.leaveType.typeName
        ? row.leaveType.typeName
        : 'Unknown Leave Type';
    if (!leaveTypeMap.has(typeName)) {
      leaveTypeMap.set(typeName, {
        typeName,
        applications: 0,
        totalDays: 0,
        approvedDays: 0,
      });
    }
    const ltEntry = leaveTypeMap.get(typeName);
    ltEntry.applications += 1;
    ltEntry.totalDays += days;
    if (row.status === 'Approved') {
      ltEntry.approvedDays += days;
    }

    const empKey =
      row.applicant && row.applicant._id
        ? String(row.applicant._id)
        : 'unknown-employee';
    if (!employeeMap.has(empKey)) {
      employeeMap.set(empKey, {
        employeeId: empKey,
        name: row.applicant ? row.applicant.name : 'Unknown Employee',
        department: row.applicant ? row.applicant.department : '',
        position: row.applicant ? row.applicant.position : '',
        applications: 0,
        totalDays: 0,
        approvedDays: 0,
      });
    }
    const empEntry = employeeMap.get(empKey);
    empEntry.applications += 1;
    empEntry.totalDays += days;
    if (row.status === 'Approved') {
      empEntry.approvedDays += days;
    }
  }

  summary.byLeaveType = Array.from(leaveTypeMap.values()).sort(
    (a, b) => b.totalDays - a.totalDays
  );
  summary.byEmployee = Array.from(employeeMap.values()).sort(
    (a, b) => b.totalDays - a.totalDays
  );

  await logActivity({
    req,
    user: req.user,
    action: 'REPORT_GENERATED',
    entity: 'Report',
    details: `Generated leave report (${rows.length} record(s), format=${
      format === 'csv' ? 'CSV' : 'JSON'
    }).`,
  });

  if (format === 'csv') {
    const headers = [
      'Application ID',
      'Employee Name',
      'Email',
      'Department',
      'Position',
      'Leave Type',
      'Start Date',
      'End Date',
      'Working Days',
      'Status',
      'Reason',
      'Admin Remarks',
      'Reviewed By',
      'Reviewed At',
      'Filed At',
    ];

    const csvLines = [headers.map(escapeCsvCell).join(',')];
    for (const r of rows) {
      const line = [
        r._id,
        r.applicant ? r.applicant.name : '',
        r.applicant ? r.applicant.email : '',
        r.applicant ? r.applicant.department : '',
        r.applicant ? r.applicant.position : '',
        r.leaveType ? r.leaveType.typeName : '',
        formatDateYmd(r.startDate),
        formatDateYmd(r.endDate),
        r.numberOfDays,
        r.status,
        r.reason,
        r.adminRemarks || '',
        r.reviewedBy ? r.reviewedBy.name : '',
        formatDateYmd(r.reviewedAt),
        formatDateYmd(r.createdAt),
      ];
      csvLines.push(line.map(escapeCsvCell).join(','));
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cvsu-ceit-leave-report-${formatDateYmd(new Date())}.csv"`
    );
    return res.status(200).send(csvLines.join('\r\n'));
  }

  return res.status(200).json({
    success: true,
    message: 'Leave report generated successfully.',
    data: {
      generatedAt: new Date().toISOString(),
      generatedBy: {
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      filters: {
        from: from || null,
        to: to || null,
        status: status || null,
        leaveType: leaveType || null,
        department: department || null,
        employee: employee || null,
      },
      summary,
      rows,
    },
  });
});

module.exports = {
  getLeaveReport,
};
