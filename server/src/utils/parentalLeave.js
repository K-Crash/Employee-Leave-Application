const { toUtcMidnight } = require('./dateUtils');

const USER_SEXES = ['Male', 'Female'];

const MATERNITY_CATEGORIES = {
  'Standard Maternity Leave – Live Birth': {
    label: 'Standard Maternity Leave – Live Birth',
    maxDays: 105,
    compensationType: 'Full Pay',
    unit: 'calendar',
    law: 'RA 11210',
  },
  'Solo Parent Additional Leave': {
    label: 'Solo Parent Additional Leave',
    maxDays: 120,
    baseDays: 105,
    additionalDays: 15,
    compensationType: 'Full Pay',
    unit: 'calendar',
    law: 'RA 11210 / RA 8972',
  },
  'Miscarriage / Emergency Termination of Pregnancy': {
    label: 'Miscarriage / Emergency Termination of Pregnancy',
    maxDays: 60,
    compensationType: 'Full Pay',
    unit: 'calendar',
    law: 'RA 11210',
  },
  'Optional Extension': {
    label: 'Optional Extension',
    maxDays: 30,
    compensationType: 'Without Pay',
    unit: 'calendar',
    law: 'RA 11210',
  },
};

const MATERNITY_CATEGORY_NAMES = Object.keys(MATERNITY_CATEGORIES);
const PATERNITY_DELIVERY_TYPES = ['Live Birth', 'Miscarriage'];
const PATERNITY_CIVIL_STATUSES = ['Married', 'Single', 'Widowed', 'Separated'];
const PATERNITY_MAX_WORKING_DAYS = 7;
const PATERNITY_MAX_COVERED_DELIVERIES = 4;

function isMaternityLeaveType(leaveTypeDoc) {
  if (!leaveTypeDoc || !leaveTypeDoc.typeName) return false;
  return /maternity/i.test(String(leaveTypeDoc.typeName));
}

function isPaternityLeaveType(leaveTypeDoc) {
  if (!leaveTypeDoc || !leaveTypeDoc.typeName) return false;
  return /paternity/i.test(String(leaveTypeDoc.typeName));
}

function isLeaveTypeAllowedForSex(leaveTypeDoc, sex) {
  if (isMaternityLeaveType(leaveTypeDoc)) {
    return sex === 'Female';
  }
  if (isPaternityLeaveType(leaveTypeDoc)) {
    return sex === 'Male';
  }
  return true;
}

function calculateCalendarDays(startInput, endInput) {
  const start = toUtcMidnight(startInput);
  const end = toUtcMidnight(endInput);
  if (!start || !end || end.getTime() < start.getTime()) {
    return 0;
  }
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    if (lower === 'true' || lower === 'yes' || lower === '1') return true;
    if (lower === 'false' || lower === 'no' || lower === '0') return false;
  }
  return false;
}

function evaluateMaternityApplication({ body = {}, startDate, endDate, hasDocument }) {
  const errors = [];
  const eligibilityIssues = [];

  const category = String(
    body.parentalCategory || 'Standard Maternity Leave – Live Birth'
  ).trim();
  const config = MATERNITY_CATEGORIES[category];
  if (!config) {
    errors.push({
      field: 'parentalCategory',
      message: 'Please select a valid Maternity Leave category under RA 11210.',
    });
    return { valid: false, errors };
  }

  const calendarDays = calculateCalendarDays(startDate, endDate);
  if (calendarDays < 1) {
    errors.push({
      field: 'endDate',
      message: 'Maternity leave must cover at least 1 calendar day.',
    });
  } else if (calendarDays > config.maxDays) {
    errors.push({
      field: 'endDate',
      message:
        category === 'Miscarriage / Emergency Termination of Pregnancy'
          ? `Miscarriage / Emergency Termination of Pregnancy is limited to ${config.maxDays} calendar days (105-day live birth duration does not apply).`
          : `${category} cannot exceed ${config.maxDays} calendar days.`,
    });
  }

  const expectedDeliveryDate = body.expectedDeliveryDate
    ? toUtcMidnight(body.expectedDeliveryDate)
    : null;
  const actualDeliveryDate = body.actualDeliveryDate
    ? toUtcMidnight(body.actualDeliveryDate)
    : null;

  if (body.expectedDeliveryDate && !expectedDeliveryDate) {
    errors.push({
      field: 'expectedDeliveryDate',
      message: 'Expected delivery date must be a valid date.',
    });
  }
  if (body.actualDeliveryDate && !actualDeliveryDate) {
    errors.push({
      field: 'actualDeliveryDate',
      message: 'Actual delivery date must be a valid date.',
    });
  }

  if (!hasDocument) {
    errors.push({
      field: 'document',
      message:
        category === 'Miscarriage / Emergency Termination of Pregnancy'
          ? 'A medical certificate or supporting medical documentation is required for Miscarriage / Emergency Termination of Pregnancy.'
          : 'Supporting documentation is required for Maternity Leave applications.',
    });
  }

  const isSoloParent = parseBool(body.isSoloParent);
  const hasSoloParentId = parseBool(body.hasSoloParentId);
  const soloParentIdNumber =
    typeof body.soloParentIdNumber === 'string'
      ? body.soloParentIdNumber.trim().slice(0, 80)
      : '';

  if (category === 'Solo Parent Additional Leave') {
    if (!isSoloParent) {
      eligibilityIssues.push(
        'Employee did not confirm qualified Solo Parent status under RA 8972.'
      );
    }
    if (!hasSoloParentId) {
      eligibilityIssues.push(
        'Solo Parent ID is not currently indicated as available; administrator verification of supporting documentation is required.'
      );
    } else if (!soloParentIdNumber) {
      errors.push({
        field: 'soloParentIdNumber',
        message: 'Please provide your Solo Parent ID number when Solo Parent ID is available.',
      });
    }
    eligibilityIssues.push(
      'Additional 15 days for Solo Mothers (120 calendar days total) requires Administrator verification of Solo Parent eligibility and supporting documentation before approval.'
    );
  }

  const extensionNoticeProvided = parseBool(body.extensionNoticeProvided);
  if (category === 'Optional Extension') {
    if (!extensionNoticeProvided) {
      eligibilityIssues.push(
        'Written notice at least 45 days before the end of the 105-day maternity leave was not confirmed (subject to applicable legal exceptions; requires Administrator review).'
      );
    }
  }

  // Optional 7-day allocation to Father or Alternate Caregiver (deducted from existing entitlement)
  const allocationEnabled = parseBool(body.allocationEnabled);
  const allocationDays = allocationEnabled ? parseInt(String(body.allocationDays || '0'), 10) : 0;
  const allocationRecipientType = allocationEnabled
    ? String(body.allocationRecipientType || '').trim()
    : '';
  const allocationRecipientName = allocationEnabled
    ? String(body.allocationRecipientName || '').trim().slice(0, 120)
    : '';
  const allocationRecipientRelationship = allocationEnabled
    ? String(body.allocationRecipientRelationship || '').trim().slice(0, 80)
    : '';
  const allocationMotherConsent = allocationEnabled
    ? parseBool(body.allocationMotherConsent)
    : false;
  const allocationFatherEmployedAndCohabiting = allocationEnabled
    ? parseBool(body.allocationFatherEmployedAndCohabiting)
    : false;

  if (allocationEnabled) {
    if (category === 'Miscarriage / Emergency Termination of Pregnancy' || category === 'Optional Extension') {
      errors.push({
        field: 'allocationEnabled',
        message:
          'Maternity leave allocation (up to 7 days) applies only to paid live-birth maternity leave.',
      });
    }
    if (!Number.isInteger(allocationDays) || allocationDays < 1 || allocationDays > 7) {
      errors.push({
        field: 'allocationDays',
        message: 'Allocated maternity leave days must be between 1 and 7 days.',
      });
    }
    if (!['Father', 'Alternate Caregiver'].includes(allocationRecipientType)) {
      errors.push({
        field: 'allocationRecipientType',
        message: 'Select either Father or Alternate Caregiver as the allocation recipient.',
      });
    }
    if (allocationRecipientName.length < 2) {
      errors.push({
        field: 'allocationRecipientName',
        message: 'Please enter the full name of the allocation recipient.',
      });
    }
    if (!allocationMotherConsent) {
      errors.push({
        field: 'allocationMotherConsent',
        message:
          "The mother's written consent is required to allocate maternity leave days.",
      });
    }
    if (
      allocationRecipientType === 'Alternate Caregiver' &&
      allocationRecipientRelationship.length < 2
    ) {
      errors.push({
        field: 'allocationRecipientRelationship',
        message:
          'Please specify the relationship of the qualified alternate caregiver.',
      });
    }
    if (
      allocationRecipientType === 'Father' &&
      !allocationFatherEmployedAndCohabiting
    ) {
      eligibilityIssues.push(
        'Allocation to the child’s father requires verification of applicable employment and cohabitation requirements under RA 11210.'
      );
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const statutoryEligible =
    category === 'Solo Parent Additional Leave'
      ? isSoloParent && hasSoloParentId
      : category === 'Optional Extension'
      ? extensionNoticeProvided
      : true;

  let eligibilityClassification = `Statutory Maternity Leave (${config.law}) — ${config.compensationType}`;
  if (category === 'Solo Parent Additional Leave') {
    eligibilityClassification =
      'Pending Administrator Verification — Solo Parent Additional Leave (RA 11210 / RA 8972)';
  } else if (category === 'Optional Extension') {
    eligibilityClassification =
      'Optional 30-Day Maternity Extension (Without Pay) — Requires Administrator Approval';
  }

  return {
    valid: true,
    errors: [],
    numberOfDays: calendarDays,
    durationUnit: 'calendar',
    compensationType: config.compensationType,
    parentalCategory: category,
    expectedDeliveryDate,
    actualDeliveryDate,
    statutoryEligible,
    eligibilityClassification,
    eligibilityIssues,
    maternityDetails: {
      isSoloParent,
      hasSoloParentId,
      soloParentIdNumber,
      extensionNoticeProvided,
      allocationEnabled,
      allocationDays,
      allocationRecipientType,
      allocationRecipientName,
      allocationRecipientRelationship,
      allocationMotherConsent,
      allocationFatherEmployedAndCohabiting,
    },
  };
}

function evaluatePaternityApplication({
  body = {},
  workingDays,
  hasDocument,
  employeeSex,
  approvedDeliveriesInDb = 0,
}) {
  const errors = [];
  const eligibilityIssues = [];

  const civilStatus = String(body.civilStatus || '').trim();
  if (!PATERNITY_CIVIL_STATUSES.includes(civilStatus)) {
    errors.push({
      field: 'civilStatus',
      message: 'Please select your civil status.',
    });
  }

  if (
    body.isLegallyMarried === undefined ||
    body.isLegallyMarried === null ||
    String(body.isLegallyMarried).trim() === ''
  ) {
    errors.push({
      field: 'isLegallyMarried',
      message: 'Please indicate whether you are legally married.',
    });
  }
  const isLegallyMarried = parseBool(body.isLegallyMarried);

  const spouseName =
    typeof body.spouseName === 'string' ? body.spouseName.trim().slice(0, 120) : '';
  if (isLegallyMarried && spouseName.length < 2) {
    errors.push({
      field: 'spouseName',
      message: "Please enter your lawful spouse's full name.",
    });
  }

  if (
    body.isCohabitingWithSpouse === undefined ||
    body.isCohabitingWithSpouse === null ||
    String(body.isCohabitingWithSpouse).trim() === ''
  ) {
    errors.push({
      field: 'isCohabitingWithSpouse',
      message: 'Please indicate whether you are cohabiting with your lawful spouse.',
    });
  }
  const isCohabitingWithSpouse = parseBool(body.isCohabitingWithSpouse);

  const deliveryType = String(body.deliveryType || '').trim();
  if (!PATERNITY_DELIVERY_TYPES.includes(deliveryType)) {
    errors.push({
      field: 'deliveryType',
      message: 'Please select Type of Delivery (Live Birth or Miscarriage).',
    });
  }

  const parsedPrevDeliveries = Number(body.previousDeliveriesCovered);
  if (
    body.previousDeliveriesCovered === undefined ||
    body.previousDeliveriesCovered === '' ||
    !Number.isInteger(parsedPrevDeliveries) ||
    parsedPrevDeliveries < 0 ||
    parsedPrevDeliveries > 20
  ) {
    errors.push({
      field: 'previousDeliveriesCovered',
      message: 'Please enter a valid number of previous deliveries covered (0 or more).',
    });
  }

  const expectedDeliveryDate = body.expectedDeliveryDate
    ? toUtcMidnight(body.expectedDeliveryDate)
    : null;
  const actualDeliveryDate = body.actualDeliveryDate
    ? toUtcMidnight(body.actualDeliveryDate)
    : null;

  if (!expectedDeliveryDate) {
    errors.push({
      field: 'expectedDeliveryDate',
      message: 'Expected date of delivery is required.',
    });
  }
  if (body.actualDeliveryDate && !actualDeliveryDate) {
    errors.push({
      field: 'actualDeliveryDate',
      message: 'Actual date of delivery must be a valid date.',
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // Evaluate RA 8187 statutory conditions
  if (employeeSex !== 'Male') {
    eligibilityIssues.push('Employee registered sex must be Male under RA 8187.');
  }
  if (!isLegallyMarried || civilStatus !== 'Married') {
    eligibilityIssues.push(
      'RA 8187 requires the male employee to be legally married to the child’s mother.'
    );
  }
  if (!isCohabitingWithSpouse) {
    eligibilityIssues.push(
      'RA 8187 requires the employee to be cohabiting with his lawful spouse (subject to applicable legal exceptions).'
    );
  }
  const effectivePreviousDeliveries = Math.max(
    parsedPrevDeliveries,
    Number(approvedDeliveriesInDb) || 0
  );
  if (effectivePreviousDeliveries >= PATERNITY_MAX_COVERED_DELIVERIES) {
    eligibilityIssues.push(
      `Statutory paternity leave under RA 8187 applies only to the first ${PATERNITY_MAX_COVERED_DELIVERIES} deliveries (${effectivePreviousDeliveries} previous deliveries already recorded).`
    );
  }
  if (workingDays > PATERNITY_MAX_WORKING_DAYS) {
    eligibilityIssues.push(
      `Requested ${workingDays} working day(s) exceeds the statutory entitlement of ${PATERNITY_MAX_WORKING_DAYS} working days under RA 8187.`
    );
  }
  if (!hasDocument) {
    eligibilityIssues.push(
      'Required supporting documentation (e.g., Marriage Certificate, Paternity Notification Form, Birth Certificate or Medical Certificate) is missing.'
    );
  }

  const statutoryEligible = eligibilityIssues.length === 0;
  const eligibilityClassification = statutoryEligible
    ? 'Statutory Paternity Leave (RA 8187) — 7 Working Days Full Pay'
    : 'Non-Statutory / Unmet Eligibility Requirements — Requires Administrator Review';

  return {
    valid: true,
    errors: [],
    numberOfDays: workingDays,
    durationUnit: 'working',
    compensationType: 'Full Pay',
    parentalCategory: 'Paternity Leave – 7 Working Days',
    expectedDeliveryDate,
    actualDeliveryDate,
    statutoryEligible,
    eligibilityClassification,
    eligibilityIssues,
    paternityDetails: {
      civilStatus,
      isLegallyMarried,
      spouseName,
      isCohabitingWithSpouse,
      deliveryType,
      previousDeliveriesCovered: parsedPrevDeliveries,
    },
  };
}

module.exports = {
  USER_SEXES,
  MATERNITY_CATEGORIES,
  MATERNITY_CATEGORY_NAMES,
  PATERNITY_DELIVERY_TYPES,
  PATERNITY_CIVIL_STATUSES,
  PATERNITY_MAX_WORKING_DAYS,
  PATERNITY_MAX_COVERED_DELIVERIES,
  isMaternityLeaveType,
  isPaternityLeaveType,
  isLeaveTypeAllowedForSex,
  calculateCalendarDays,
  evaluateMaternityApplication,
  evaluatePaternityApplication,
};
