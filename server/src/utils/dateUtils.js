const MAX_PAST_DAYS = 30;
const MAX_RANGE_DAYS = 365;

/**
 * Parses a Date object or ISO/YYYY-MM-DD date string into a UTC midnight Date.
 * Returns null if the input is not a valid date.
 */
function toUtcMidnight(input) {
  if (!input) return null;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymdMatch) {
      const year = Number(ymdMatch[1]);
      const month = Number(ymdMatch[2]) - 1;
      const day = Number(ymdMatch[3]);
      const d = new Date(Date.UTC(year, month, day));
      if (
        d.getUTCFullYear() !== year ||
        d.getUTCMonth() !== month ||
        d.getUTCDate() !== day
      ) {
        return null;
      }
      return d;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Date(
      Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
    );
  }
  return null;
}

/**
 * Computes the number of working days (Monday-Friday) between startDate and endDate inclusive.
 * Returns 0 if dates are invalid or endDate < startDate.
 */
function calculateWorkingDays(startInput, endInput) {
  const start = toUtcMidnight(startInput);
  const end = toUtcMidnight(endInput);
  if (!start || !end || end.getTime() < start.getTime()) {
    return 0;
  }

  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime()) {
    const dayOfWeek = cursor.getUTCDay(); // 0 = Sun, 6 = Sat
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

/**
 * Validates leave start and end dates according to business & security rules:
 * - Both must be valid dates
 * - endDate >= startDate
 * - startDate not earlier than MAX_PAST_DAYS (30 days) before today
 * - Calendar span <= MAX_RANGE_DAYS (365 days)
 * - Working days (Mon-Fri) >= 1
 */
function validateLeaveDates(startInput, endInput, options = {}) {
  const maxPastDays =
    options.maxPastDays !== undefined ? options.maxPastDays : MAX_PAST_DAYS;
  const maxRangeDays =
    options.maxRangeDays !== undefined ? options.maxRangeDays : MAX_RANGE_DAYS;
  const now = options.referenceDate ? toUtcMidnight(options.referenceDate) : toUtcMidnight(new Date());

  const errors = [];
  const start = toUtcMidnight(startInput);
  const end = toUtcMidnight(endInput);

  if (!start) {
    errors.push({ field: 'startDate', message: 'A valid start date is required.' });
  }
  if (!end) {
    errors.push({ field: 'endDate', message: 'A valid end date is required.' });
  }
  if (errors.length > 0) {
    return { valid: false, errors, startDate: null, endDate: null, workingDays: 0 };
  }

  if (end.getTime() < start.getTime()) {
    errors.push({
      field: 'endDate',
      message: 'End date must be on or after the start date.',
    });
  }

  const earliestAllowed = new Date(now.getTime());
  earliestAllowed.setUTCDate(earliestAllowed.getUTCDate() - maxPastDays);
  if (start.getTime() < earliestAllowed.getTime()) {
    errors.push({
      field: 'startDate',
      message: `Start date cannot be earlier than ${maxPastDays} days in the past.`,
    });
  }

  const calendarSpanDays =
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  if (calendarSpanDays > maxRangeDays) {
    errors.push({
      field: 'endDate',
      message: `Leave date range cannot exceed ${maxRangeDays} calendar days.`,
    });
  }

  const workingDays = calculateWorkingDays(start, end);
  if (errors.length === 0 && workingDays < 1) {
    errors.push({
      field: 'startDate',
      message:
        'Selected date range must contain at least 1 working day (Monday to Friday).',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    startDate: start,
    endDate: end,
    workingDays,
  };
}

/**
 * Escapes special characters in user search strings before building RegExp.
 */
function escapeRegex(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  MAX_PAST_DAYS,
  MAX_RANGE_DAYS,
  toUtcMidnight,
  calculateWorkingDays,
  validateLeaveDates,
  escapeRegex,
};
