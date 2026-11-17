const {
  CSRF_HEADER,
  connectDB,
  disconnectDB,
  clearTestDB,
  createLoggedInAgent,
  User,
  LeaveType,
  LeaveApplication,
} = require('./setup');
const { toUtcMidnight } = require('../src/utils/dateUtils');

let adminUser;
let employeeUser;

beforeAll(async () => {
  await connectDB();
});

beforeEach(async () => {
  await clearTestDB();

  adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@cvsu.edu.ph',
    password: 'Admin@12345',
    role: 'admin',
    department: "CEIT Dean's Office",
    position: 'Administrator',
  });

  employeeUser = await User.create({
    name: 'Employee User',
    email: 'emp@cvsu.edu.ph',
    password: 'Employee@12345',
    role: 'employee',
    department: 'Department of Information Technology',
    position: 'Instructor',
  });
});

afterAll(async () => {
  await clearTestDB();
  await disconnectDB();
});

describe('Leave Types API (/api/leave-types)', () => {
  test('Admin can create, update, list all, and delete unreferenced leave types; duplicate names return 409', async () => {
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });
    const { agent: empAgent } = await createLoggedInAgent({
      email: employeeUser.email,
      password: 'Employee@12345',
    });

    const empCreate = await empAgent
      .post('/api/leave-types')
      .set(CSRF_HEADER)
      .send({ typeName: 'Unauthorized Leave', maxDaysPerYear: 5 });
    expect(empCreate.status).toBe(403);

    const createRes = await adminAgent
      .post('/api/leave-types')
      .set(CSRF_HEADER)
      .send({
        typeName: 'Study Leave',
        maxDaysPerYear: 30,
        description: 'Academic research leave',
        requiresDocument: true,
        isActive: true,
      });
    expect(createRes.status).toBe(201);
    const ltId = createRes.body.data._id;

    const dupRes = await adminAgent
      .post('/api/leave-types')
      .set(CSRF_HEADER)
      .send({
        typeName: 'study leave',
        maxDaysPerYear: 10,
      });
    expect(dupRes.status).toBe(409);

    const updateRes = await adminAgent
      .put(`/api/leave-types/${ltId}`)
      .set(CSRF_HEADER)
      .send({
        typeName: 'Study Leave',
        maxDaysPerYear: 45,
        isActive: false,
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.maxDaysPerYear).toBe(45);
    expect(updateRes.body.data.isActive).toBe(false);

    const empList = await empAgent.get('/api/leave-types');
    expect(empList.status).toBe(200);
    expect(empList.body.data).toHaveLength(0);

    const adminList = await adminAgent.get('/api/leave-types?all=true');
    expect(adminList.status).toBe(200);
    expect(adminList.body.data).toHaveLength(1);

    const delRes = await adminAgent
      .delete(`/api/leave-types/${ltId}`)
      .set(CSRF_HEADER);
    expect(delRes.status).toBe(200);
  });

  test('DELETE /api/leave-types/:id returns 409 when referenced by an existing application', async () => {
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    const lt = await LeaveType.create({
      typeName: 'Vacation Leave',
      maxDaysPerYear: 15,
      isActive: true,
    });

    const monday = toUtcMidnight('2026-11-16');
    await LeaveApplication.create({
      applicant: employeeUser._id,
      leaveType: lt._id,
      startDate: monday,
      endDate: monday,
      reason: 'Referenced leave type application.',
      status: 'Pending',
    });

    const delBlocked = await adminAgent
      .delete(`/api/leave-types/${lt._id}`)
      .set(CSRF_HEADER);
    expect(delBlocked.status).toBe(409);
  });
});
