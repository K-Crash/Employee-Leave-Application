const {
  app,
  request,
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

describe('Users API (/api/users) & Profile self-service', () => {
  test('RBAC: Employee cannot access admin /api/users endpoints (403)', async () => {
    const { agent: empAgent } = await createLoggedInAgent({
      email: employeeUser.email,
      password: 'Employee@12345',
    });

    const listRes = await empAgent.get('/api/users');
    expect(listRes.status).toBe(403);

    const createRes = await empAgent
      .post('/api/users')
      .set(CSRF_HEADER)
      .send({
        name: 'Hacker',
        email: 'hacker@cvsu.edu.ph',
        password: 'Password@123',
        role: 'admin',
      });
    expect(createRes.status).toBe(403);
  });

  test('Admin can create, read, update, and delete users; self-delete and deleting users with applications are blocked', async () => {
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    // Create employee -> 201
    const createRes = await adminAgent
      .post('/api/users')
      .set(CSRF_HEADER)
      .send({
        name: 'New Staff Member',
        email: 'newstaff@cvsu.edu.ph',
        password: 'Employee@12345',
        role: 'employee',
        department: 'CEIT Administrative Services',
        position: 'Staff',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.password).toBeUndefined();
    const newUserId = createRes.body.data._id;

    // Get user by ID -> 200
    const getRes = await adminAgent.get(`/api/users/${newUserId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.applicationCounts).toBeDefined();

    // Self-demotion or self-deactivation is blocked -> 400
    const selfDeactivate = await adminAgent
      .put(`/api/users/${adminUser._id}`)
      .set(CSRF_HEADER)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);

    // Self-delete is blocked -> 400
    const selfDelete = await adminAgent
      .delete(`/api/users/${adminUser._id}`)
      .set(CSRF_HEADER);
    expect(selfDelete.status).toBe(400);

    // Deleting a user who has applications is blocked -> 409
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
      reason: 'Employee application preventing hard delete.',
      status: 'Pending',
    });

    const delWithApps = await adminAgent
      .delete(`/api/users/${employeeUser._id}`)
      .set(CSRF_HEADER);
    expect(delWithApps.status).toBe(409);

    // Deleting user without applications succeeds -> 200
    const delClean = await adminAgent
      .delete(`/api/users/${newUserId}`)
      .set(CSRF_HEADER);
    expect(delClean.status).toBe(200);
  });

  test('PATCH /api/users/me/profile updates permitted fields and ignores role/email escalation', async () => {
    const { agent: empAgent } = await createLoggedInAgent({
      email: employeeUser.email,
      password: 'Employee@12345',
    });

    const res = await empAgent
      .patch('/api/users/me/profile')
      .set(CSRF_HEADER)
      .send({
        name: 'Updated Employee Name',
        department: 'Department of Computer Science',
        position: 'Professor',
        role: 'admin',
        email: 'changed@cvsu.edu.ph',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Updated Employee Name');
    expect(res.body.data.department).toBe('Department of Computer Science');
    expect(res.body.data.position).toBe('Professor');
    expect(res.body.data.role).toBe('employee');
    expect(res.body.data.email).toBe(employeeUser.email);
  });
});
