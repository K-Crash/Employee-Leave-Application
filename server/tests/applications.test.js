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
let vacationType;
let specialType;
let maternityType;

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
    department: 'Department of Information Technology',
    position: 'Professor',
  });

  empB = await User.create({
    name: 'Employee Beta',
    email: 'beta@cvsu.edu.ph',
    password: 'Employee@12345',
    role: 'employee',
    department: 'Department of Computer Science',
    position: 'Instructor',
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
});
