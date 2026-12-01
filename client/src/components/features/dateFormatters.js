export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toInputDateValue(dateVal) {
  if (!dateVal) return '';
  if (typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
    return dateVal;
  }
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function getMinAllowedStartDate() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

export function calculateWorkingDaysClient(startStr, endStr) {
  if (!startStr || !endStr) return 0;
  const startParts = startStr.split('-').map(Number);
  const endParts = endStr.split('-').map(Number);
  if (startParts.length !== 3 || endParts.length !== 3) return 0;

  const start = new Date(
    Date.UTC(startParts[0], startParts[1] - 1, startParts[2])
  );
  const end = new Date(Date.UTC(endParts[0], endParts[1] - 1, endParts[2]));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }

  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

export function calculateCalendarDaysClient(startStr, endStr) {
  if (!startStr || !endStr) return 0;
  const startParts = startStr.split('-').map(Number);
  const endParts = endStr.split('-').map(Number);
  if (startParts.length !== 3 || endParts.length !== 3) return 0;

  const start = new Date(
    Date.UTC(startParts[0], startParts[1] - 1, startParts[2])
  );
  const end = new Date(Date.UTC(endParts[0], endParts[1] - 1, endParts[2]));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }

  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export const MATERNITY_LEAVE_CATEGORIES = [
  {
    value: 'Standard Maternity Leave – Live Birth',
    durationLabel: '105 calendar days',
    maxDays: 105,
    compensation: 'Full Pay',
    law: 'RA 11210',
    summary:
      'Applies to live childbirth regardless of delivery method (normal or caesarean). Requires supporting documentation.',
  },
  {
    value: 'Solo Parent Additional Leave',
    durationLabel: 'Additional 15 days (120 calendar days total)',
    maxDays: 120,
    compensation: 'Full Pay',
    law: 'RA 11210 / RA 8972',
    summary:
      'For qualified solo mothers under the Solo Parents’ Welfare Act. Requires Administrator verification of Solo Parent ID and supporting documents.',
  },
  {
    value: 'Miscarriage / Emergency Termination of Pregnancy',
    durationLabel: '60 calendar days',
    maxDays: 60,
    compensation: 'Full Pay',
    law: 'RA 11210',
    summary:
      'Applies to qualified cases of miscarriage or emergency termination of pregnancy. Requires medical certificate (105-day duration does not apply).',
  },
  {
    value: 'Optional Extension',
    durationLabel: 'Additional 30 calendar days',
    maxDays: 30,
    compensation: 'Without Pay',
    law: 'RA 11210',
    summary:
      'Optional unpaid extension for live childbirth. Requires written notice at least 45 days before end of the 105-day maternity leave (subject to legal exceptions) and Administrator approval.',
  },
];

export const CEIT_DEPARTMENTS = [
  'Department of Agriculture and Food Engineering (DAFE)',
  'Department of Civil Engineering (DCEA)',
  'Department of Computer, Electronics, and Electrical Engineering (DCEEE)',
  'Department of Industrial Engineering and Technology (DIET)',
  'Department of Information Technology (DIT)',
];
