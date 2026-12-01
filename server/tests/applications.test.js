const {
  app,
  CSRF_HEADER,
  connectDB,
  disconnectDB,
  clearTestDB,
  createLoggedInAgent,
  User,
  LeaveType,
} = require('./setup');
const {
  calculateWorkingDays,
  validateLeaveDates,
  toUtcMidnight,
} = require('../src/utils/dateUtils');

let adminUser;
let empA;
let empB;
let empNoSex;
let vacationType;
let specialType;
let maternityType;
let paternityType;

const VALID_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
  'utf8'
);

function getFutureWeekday(offsetDays) {
  const d = toUtcMidnight(new Date());
  d.setUTCDate(d.getUTCDate() + offsetDays);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

beforeAll(async () => {
  await connectDB();
});

beforeEach(async () => {
  await clearTestDB();

  adminUser = await User.create({
    name: 'CEIT Admin',
    email: 'admin@cvsu.edu.ph',
    password: 'Admin@12345',
    role: 'admin',
    department: "CEIT Dean's Office",
    position: 'Administrator',
  });

  empA = await User.create({
    name: 'Employee Alpha',
    email: 'alpha@cvsu.edu.ph',
    password: 'Employee@12345',
    role: 'employee',
    department: 'Department of Information Technology (DIT)',
    position: 'Professor',
    sex: 'Female',
  });

  empB = await User.create({
    name: 'Employee Beta',
    email: 'beta@cvsu.edu.ph',
    password: 'Employee@12345',
    role: 'employee',
    department: 'Department of Civil Engineering (DCEA)',
    position: 'Instructor',
    sex: 'Male',
  });

  empNoSex = await User.create({
    name: 'Existing Legacy Employee',
    email: 'legacy@cvsu.edu.ph',
    password: 'Employee@12345',
    role: 'employee',
    department: 'Department of Information Technology (DIT)',
    position: 'Staff',
    sex: null,
  });

  vacationType = await LeaveType.create({
    typeName: 'Vacation Leave',
    maxDaysPerYear: 15,
    requiresDocument: false,
    isActive: true,
  });

  specialType = await LeaveType.create({
    typeName: 'Special Privilege Leave',
    maxDaysPerYear: 2,
    requiresDocument: false,
    isActive: true,
  });

  maternityType = await LeaveType.create({
    typeName: 'Maternity Leave',
    maxDaysPerYear: 105,
    requiresDocument: true,
    isActive: true,
  });

  paternityType = await LeaveType.create({
    typeName: 'Paternity Leave',
    maxDaysPerYear: 7,
    requiresDocument: true,
    isActive: true,
  });
});

afterAll(async () => {
  await clearTestDB();
  await disconnectDB();
});

describe('Date & Working-Day Business Utilities', () => {
  test('calculateWorkingDays counts Monday-Friday only and excludes weekends', () => {
    expect(calculateWorkingDays('2026-11-16', '2026-11-22')).toBe(5);
    expect(calculateWorkingDays('2026-11-21', '2026-11-22')).toBe(0);
    expect(calculateWorkingDays('2026-11-20', '2026-11-16')).toBe(0);
  });

  test('validateLeaveDates rejects endDate < startDate and dates > 30 days in the past', () => {
    const ref = '2026-11-17';
    const reversed = validateLeaveDates('2026-11-20', '2026-11-18', {
      referenceDate: ref,
    });
    expect(reversed.valid).toBe(false);

    const tooOld = validateLeaveDates('2026-09-01', '2026-09-02', {
      referenceDate: ref,
    });
    expect(tooOld.valid).toBe(false);
  });
});

describe('Leave Applications CRUD, Privacy, Overlap, Balance, and Review Workflow', () => {
  test('GET /api/applications returns 200 with empty array when no records exist', async () => {
    const { agent } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });

    const res = await agent.get('/api/applications');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.total).toBe(0);
  });

  test('POST /api/applications validates fields, blocks admin submission, enforces document requirement, overlap, and balance', async () => {
    const { agent: empAgent } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    const start = getFutureWeekday(5);

    const adminAttempt = await adminAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(vacationType._id),
        startDate: start,
        endDate: start,
        reason: 'Admin trying to apply for leave should be forbidden.',
      });
    expect(adminAttempt.status).toBe(403);

    const missingRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({});
    expect(missingRes.status).toBe(400);

    const laterDate = getFutureWeekday(12);
    const reversedRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(vacationType._id),
        startDate: laterDate,
        endDate: start,
        reason: 'End date is earlier than start date test case.',
      });
    expect(reversedRes.status).toBe(400);

    const missingDocRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(maternityType._id),
        startDate: start,
        endDate: start,
        reason: 'Applying for maternity leave without attaching a PDF.',
      });
    expect(missingDocRes.status).toBe(400);

    const validRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(specialType._id),
        startDate: start,
        endDate: start,
        reason: 'Attending personal civil service milestone event in Indang.',
      });
    expect(validRes.status).toBe(201);
    expect(validRes.body.data.status).toBe('Pending');
    expect(validRes.body.data.numberOfDays).toBe(1);

    const overlapRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(vacationType._id),
        startDate: start,
        endDate: start,
        reason: 'Overlapping application on the exact same date.',
      });
    expect(overlapRes.status).toBe(409);

    const nextWeekMon = '2026-11-30';
    const nextWeekTue = '2026-12-01';
    const balanceExceededRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(specialType._id),
        startDate: nextWeekMon,
        endDate: nextWeekTue,
        reason: 'Requesting two more days when only one day remains available.',
      });
    expect(balanceExceededRes.status).toBe(400);
  });

  test('Data privacy & RBAC: Employee A cannot read, edit, or delete Employee B application; invalid/unknown ObjectIds handled', async () => {
    const { agent: agentA } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });
    const { agent: agentB } = await createLoggedInAgent({
      email: empB.email,
      password: 'Employee@12345',
    });

    const start = getFutureWeekday(6);
    const createdByB = await agentB
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(vacationType._id),
        startDate: start,
        endDate: start,
        reason: 'Employee B private vacation leave application.',
      });
    expect(createdByB.status).toBe(201);
    const appBId = createdByB.body.data._id;

    const listA = await agentA.get(`/api/applications?applicant=${empB._id}`);
    expect(listA.status).toBe(200);
    expect(listA.body.data).toHaveLength(0);

    const getByA = await agentA.get(`/api/applications/${appBId}`);
    expect(getByA.status).toBe(403);

    const putByA = await agentA
      .put(`/api/applications/${appBId}`)
      .set(CSRF_HEADER)
      .send({ reason: 'Unauthorized modification attempt by Employee A.' });
    expect(putByA.status).toBe(403);

    const delByA = await agentA
      .delete(`/api/applications/${appBId}`)
      .set(CSRF_HEADER);
    expect(delByA.status).toBe(403);

    const badIdRes = await agentB.get('/api/applications/not-a-valid-objectid');
    expect(badIdRes.status).toBe(400);

    const missingIdRes = await agentB.get(
      '/api/applications/507f1f77bcf86cd799439011'
    );
    expect(missingIdRes.status).toBe(404);
  });

  test('Full lifecycle: Employee edits Pending, Admin reviews (reject requires remarks, approve updates balance), Employee blocked from editing/deleting after review', async () => {
    const { agent: empAgent } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    const start = getFutureWeekday(8);
    const createRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(vacationType._id),
        startDate: start,
        endDate: start,
        reason: 'Initial reason before editing the pending leave application.',
      });
    expect(createRes.status).toBe(201);
    const appId = createRes.body.data._id;

    const editRes = await empAgent
      .put(`/api/applications/${appId}`)
      .set(CSRF_HEADER)
      .send({
        leaveType: String(vacationType._id),
        startDate: start,
        endDate: start,
        reason: 'Updated reason while application is still in Pending status.',
      });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.reason).toContain('Updated reason');

    const empReviewAttempt = await empAgent
      .patch(`/api/applications/${appId}/review`)
      .set(CSRF_HEADER)
      .send({ status: 'Approved', adminRemarks: 'Self-approval attempt' });
    expect(empReviewAttempt.status).toBe(403);

    const rejectNoRemarks = await adminAgent
      .patch(`/api/applications/${appId}/review`)
      .set(CSRF_HEADER)
      .send({ status: 'Rejected', adminRemarks: '   ' });
    expect(rejectNoRemarks.status).toBe(400);

    const approveRes = await adminAgent
      .patch(`/api/applications/${appId}/review`)
      .set(CSRF_HEADER)
      .send({ status: 'Approved', adminRemarks: 'Approved by CEIT Dean.' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('Approved');
    expect(approveRes.body.data.reviewedBy.email).toBe(adminUser.email);

    const doubleReview = await adminAgent
      .patch(`/api/applications/${appId}/review`)
      .set(CSRF_HEADER)
      .send({ status: 'Rejected', adminRemarks: 'Changed mind' });
    expect(doubleReview.status).toBe(409);

    const editAfterApprove = await empAgent
      .put(`/api/applications/${appId}`)
      .set(CSRF_HEADER)
      .send({ reason: 'Trying to edit after approval.' });
    expect(editAfterApprove.status).toBe(409);

    const cancelAfterApprove = await empAgent
      .delete(`/api/applications/${appId}`)
      .set(CSRF_HEADER);
    expect(cancelAfterApprove.status).toBe(400);

    const balRes = await empAgent.get('/api/applications/balance/me');
    expect(balRes.status).toBe(200);
    const vacBal = balRes.body.data.find((b) => b.typeName === 'Vacation Leave');
    expect(vacBal.usedDays).toBe(1);
    expect(vacBal.remainingDays).toBe(14);
  });

  test('Gender-based Parental Leave (RA 11210 & RA 8187): Female sees Maternity only, Male sees Paternity only, Missing sex blocked safely, Statutory eligibility validated', async () => {
    const { agent: femaleAgent } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });
    const { agent: maleAgent } = await createLoggedInAgent({
      email: empB.email,
      password: 'Employee@12345',
    });
    const { agent: legacyAgent } = await createLoggedInAgent({
      email: empNoSex.email,
      password: 'Employee@12345',
    });
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    // 1. Dashboard & Leave Types filtering by Sex
    const femaleDash = await femaleAgent.get('/api/dashboard/employee');
    expect(femaleDash.status).toBe(200);
    expect(femaleDash.body.data.parentalLeaveSummary.eligibleParentalType).toBe(
      'Maternity Leave'
    );
    expect(
      femaleDash.body.data.balances.some((b) => b.typeName === 'Maternity Leave')
    ).toBe(true);
    expect(
      femaleDash.body.data.balances.some((b) => b.typeName === 'Paternity Leave')
    ).toBe(false);

    const maleDash = await maleAgent.get('/api/dashboard/employee');
    expect(maleDash.status).toBe(200);
    expect(maleDash.body.data.parentalLeaveSummary.eligibleParentalType).toBe(
      'Paternity Leave'
    );
    expect(
      maleDash.body.data.balances.some((b) => b.typeName === 'Paternity Leave')
    ).toBe(true);
    expect(
      maleDash.body.data.balances.some((b) => b.typeName === 'Maternity Leave')
    ).toBe(false);

    const legacyDash = await legacyAgent.get('/api/dashboard/employee');
    expect(legacyDash.status).toBe(200);
    expect(legacyDash.body.data.parentalLeaveSummary.eligibleParentalType).toBeNull();
    expect(
      legacyDash.body.data.balances.some((b) => /maternity|paternity/i.test(b.typeName))
    ).toBe(false);

    // 2. Backend blocks cross-sex and missing-sex parental leave submissions (403)
    const femalePatBlocked = await femaleAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(paternityType._id),
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        reason: 'Female employee attempting paternity leave must be blocked.',
      });
    expect(femalePatBlocked.status).toBe(403);

    const maleMatBlocked = await maleAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(maternityType._id),
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        reason: 'Male employee attempting maternity leave must be blocked.',
      });
    expect(maleMatBlocked.status).toBe(403);

    const legacyMatBlocked = await legacyAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .send({
        leaveType: String(maternityType._id),
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        reason: 'Missing sex employee attempting maternity leave must be blocked.',
      });
    expect(legacyMatBlocked.status).toBe(403);

    // 3. Female Miscarriage > 60 calendar days rejected (400), <= 60 accepted (201)
    const miscarriageTooLong = await femaleAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(maternityType._id))
      .field('parentalCategory', 'Miscarriage / Emergency Termination of Pregnancy')
      .field('startDate', '2026-12-01')
      .field('endDate', '2027-02-20')
      .field('reason', 'Miscarriage requesting more than 60 calendar days should fail.')
      .attach('document', VALID_PDF_BUFFER, {
        filename: 'medcert.pdf',
        contentType: 'application/pdf',
      });
    expect(miscarriageTooLong.status).toBe(400);

    // 4. Female Solo Parent Additional Leave (+15 days -> 120 calendar days, Pending Admin Verification)
    const soloMatRes = await femaleAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(maternityType._id))
      .field('parentalCategory', 'Solo Parent Additional Leave')
      .field('expectedDeliveryDate', '2026-12-05')
      .field('isSoloParent', 'Yes')
      .field('hasSoloParentId', 'Yes')
      .field('soloParentIdNumber', 'SP-2026-0042')
      .field('startDate', '2026-12-01')
      .field('endDate', '2027-03-20')
      .field('reason', 'Solo mother maternity leave with Solo Parent ID for verification.')
      .attach('document', VALID_PDF_BUFFER, {
        filename: 'soloparent_doc.pdf',
        contentType: 'application/pdf',
      });
    expect(soloMatRes.status).toBe(201);
    expect(soloMatRes.body.data.status).toBe('Pending');
    expect(soloMatRes.body.data.durationUnit).toBe('calendar');
    expect(soloMatRes.body.data.compensationType).toBe('Full Pay');
    expect(soloMatRes.body.data.maternityDetails.soloParentIdNumber).toBe('SP-2026-0042');

    // 5. Qualified Male Paternity Leave (RA 8187 -> statutoryEligible: true)
    const qualifiedPatRes = await maleAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(paternityType._id))
      .field('civilStatus', 'Married')
      .field('isLegallyMarried', 'Yes')
      .field('spouseName', 'Elena Beta')
      .field('isCohabitingWithSpouse', 'Yes')
      .field('expectedDeliveryDate', '2026-12-10')
      .field('deliveryType', 'Live Birth')
      .field('previousDeliveriesCovered', '1')
      .field('startDate', '2026-12-07')
      .field('endDate', '2026-12-15')
      .field('reason', 'Qualified statutory paternity leave for lawful spouse live birth.')
      .attach('document', VALID_PDF_BUFFER, {
        filename: 'marriage_cert.pdf',
        contentType: 'application/pdf',
      });
    expect(qualifiedPatRes.status).toBe(201);
    expect(qualifiedPatRes.body.data.status).toBe('Pending');
    expect(qualifiedPatRes.body.data.statutoryEligible).toBe(true);
    expect(qualifiedPatRes.body.data.compensationType).toBe('Full Pay');

    // 6. Ineligible Male Paternity Leave (not legally married, 4th+ delivery) -> NOT auto-approved, flagged for admin review
    const ineligiblePatRes = await maleAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(paternityType._id))
      .field('civilStatus', 'Single')
      .field('isLegallyMarried', 'No')
      .field('isCohabitingWithSpouse', 'No')
      .field('expectedDeliveryDate', '2027-01-12')
      .field('deliveryType', 'Live Birth')
      .field('previousDeliveriesCovered', '4')
      .field('startDate', '2027-01-11')
      .field('endDate', '2027-01-15')
      .field('reason', 'Ineligible male paternity leave test — must not be auto-approved.');
    expect(ineligiblePatRes.status).toBe(201);
    expect(ineligiblePatRes.body.data.status).toBe('Pending');
    expect(ineligiblePatRes.body.data.statutoryEligible).toBe(false);
    expect(ineligiblePatRes.body.data.eligibilityIssues.length).toBeGreaterThanOrEqual(3);

    // 7. Admin views both applications with sex and approves/rejects
    const adminViewMat = await adminAgent.get(
      `/api/applications/${soloMatRes.body.data._id}`
    );
    expect(adminViewMat.status).toBe(200);
    expect(adminViewMat.body.data.applicant.sex).toBe('Female');

    const adminRejectIneligible = await adminAgent
      .patch(`/api/applications/${ineligiblePatRes.body.data._id}/review`)
      .set(CSRF_HEADER)
      .send({
        status: 'Rejected',
        adminRemarks: 'Does not meet RA 8187 statutory paternity eligibility requirements.',
      });
    expect(adminRejectIneligible.status).toBe(200);
    expect(adminRejectIneligible.body.data.status).toBe('Rejected');
  });
});
