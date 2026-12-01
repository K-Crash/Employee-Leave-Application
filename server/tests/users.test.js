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

  test('Employee profile details are read-only (403 on PATCH /api/users/me/profile); Admin can edit employee profile and verify/reject newly registered accounts', async () => {
    const { agent: empAgent } = await createLoggedInAgent({
      email: employeeUser.email,
      password: 'Employee@12345',
    });
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    // 1. Employee attempting direct API update on /api/users/me/profile is blocked (403)
    const empProfileAttempt = await empAgent
      .patch('/api/users/me/profile')
      .set(CSRF_HEADER)
      .send({
        name: 'Unauthorized Self Edit',
        department: 'Department of Civil Engineering (DCEA)',
        position: 'Professor',
      });
    expect(empProfileAttempt.status).toBe(403);

    // 2. Admin can edit employee's name, CEIT department, and position via PUT /api/users/:id (200)
    const adminEditRes = await adminAgent
      .put(`/api/users/${employeeUser._id}`)
      .set(CSRF_HEADER)
      .send({
        name: 'Updated Employee Name',
        department: 'Department of Agriculture and Food Engineering (DAFE)',
        position: 'Professor',
        role: 'employee',
        isActive: true,
        accountStatus: 'Approved',
      });
    expect(adminEditRes.status).toBe(200);
    expect(adminEditRes.body.data.name).toBe('Updated Employee Name');
    expect(adminEditRes.body.data.department).toBe(
      'Department of Agriculture and Food Engineering (DAFE)'
    );
    expect(adminEditRes.body.data.position).toBe('Professor');

    // 3. Newly registered account starts as Pending Verification; Employee cannot verify accounts (403)
    const regRes = await request(app)
      .post('/api/auth/register')
      .set(CSRF_HEADER)
      .send({
        name: 'Engr. Newly Registered',
        email: 'newreg@cvsu.edu.ph',
        password: 'Employee@12345',
        department:
          'Department of Computer, Electronics, and Electrical Engineering (DCEEE)',
        position: 'Instructor',
        sex: 'Female',
      });
    expect(regRes.status).toBe(201);
    const pendingUserId = regRes.body.data._id;

    const empVerifyAttempt = await empAgent
      .patch(`/api/users/${pendingUserId}/verify`)
      .set(CSRF_HEADER)
      .send({ accountStatus: 'Approved' });
    expect(empVerifyAttempt.status).toBe(403);

    // 4. Admin approves the pending account -> accountStatus = Approved, user can now log in
    const approveRes = await adminAgent
      .patch(`/api/users/${pendingUserId}/verify`)
      .set(CSRF_HEADER)
      .send({ accountStatus: 'Approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.accountStatus).toBe('Approved');
    expect(approveRes.body.data.isActive).toBe(true);

    const loginAfterApprove = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: 'newreg@cvsu.edu.ph', password: 'Employee@12345' });
    expect(loginAfterApprove.status).toBe(200);

    // 5. Admin rejects an account -> accountStatus = Rejected, user cannot log in (403)
    const rejectRes = await adminAgent
      .patch(`/api/users/${pendingUserId}/verify`)
      .set(CSRF_HEADER)
      .send({
        accountStatus: 'Rejected',
        rejectionReason: 'Unverified department credentials.',
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.accountStatus).toBe('Rejected');
    expect(rejectRes.body.data.isActive).toBe(false);

    const loginAfterReject = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: 'newreg@cvsu.edu.ph', password: 'Employee@12345' });
    expect(loginAfterReject.status).toBe(403);
    expect(loginAfterReject.body.message).toMatch(/rejected/i);
  });
});
