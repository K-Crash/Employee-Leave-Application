const {
  app,
  request,
  CSRF_HEADER,
  connectDB,
  disconnectDB,
  clearTestDB,
  createLoggedInAgent,
  User,
} = require('./setup');

beforeAll(async () => {
  await connectDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await clearTestDB();
  await disconnectDB();
});

describe('Auth API (/api/auth)', () => {
  test('POST /api/auth/register creates an employee account (201) and ignores role injection', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set(CSRF_HEADER)
      .send({
        name: 'Prof. Carlo Espineli',
        email: 'carlo.espineli@cvsu.edu.ph',
        password: 'Password@123',
        department: 'Department of Information Technology',
        position: 'Professor',
        role: 'admin',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('carlo.espineli@cvsu.edu.ph');
    expect(res.body.data.role).toBe('employee');
    expect(res.body.data.password).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409 and weak password with 400', async () => {
    await User.create({
      name: 'Existing User',
      email: 'existing@cvsu.edu.ph',
      password: 'Password@123',
      role: 'employee',
      department: 'Department of Information Technology',
      position: 'Instructor',
    });

    const dupRes = await request(app)
      .post('/api/auth/register')
      .set(CSRF_HEADER)
      .send({
        name: 'Another User',
        email: 'EXISTING@cvsu.edu.ph',
        password: 'Password@123',
        department: 'Department of Information Technology',
        position: 'Instructor',
      });
    expect(dupRes.status).toBe(409);

    const weakRes = await request(app)
      .post('/api/auth/register')
      .set(CSRF_HEADER)
      .send({
        name: 'Weak Password User',
        email: 'weak@cvsu.edu.ph',
        password: 'short',
        department: 'Department of Information Technology',
        position: 'Instructor',
      });
    expect(weakRes.status).toBe(400);
    expect(weakRes.body.errors.length).toBeGreaterThan(0);
  });

  test('POST /api/auth/login succeeds for valid user, returns generic 401 for wrong credentials, and 403 for inactive user', async () => {
    await User.create({
      name: 'Active Employee',
      email: 'active@cvsu.edu.ph',
      password: 'Employee@12345',
      role: 'employee',
      department: 'Department of Information Technology',
      position: 'Instructor',
      isActive: true,
    });

    await User.create({
      name: 'Inactive Employee',
      email: 'inactive@cvsu.edu.ph',
      password: 'Employee@12345',
      role: 'employee',
      department: 'Department of Information Technology',
      position: 'Instructor',
      isActive: false,
    });

    const validRes = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: 'active@cvsu.edu.ph', password: 'Employee@12345' });
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.email).toBe('active@cvsu.edu.ph');
    expect(validRes.body.data.password).toBeUndefined();
    expect(validRes.headers['set-cookie']).toBeDefined();

    const wrongPwdRes = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: 'active@cvsu.edu.ph', password: 'WrongPassword123' });
    expect(wrongPwdRes.status).toBe(401);
    expect(wrongPwdRes.body.message).toBe('Invalid email or password.');

    const unknownEmailRes = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: 'nobody@cvsu.edu.ph', password: 'Employee@12345' });
    expect(unknownEmailRes.status).toBe(401);
    expect(unknownEmailRes.body.message).toBe('Invalid email or password.');

    const inactiveRes = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: 'inactive@cvsu.edu.ph', password: 'Employee@12345' });
    expect(inactiveRes.status).toBe(403);
  });

  test('GET /api/auth/me, PATCH /api/auth/change-password, and POST /api/auth/logout lifecycle', async () => {
    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    await User.create({
      name: 'Session Employee',
      email: 'session@cvsu.edu.ph',
      password: 'Employee@12345',
      role: 'employee',
      department: 'Department of Information Technology',
      position: 'Instructor',
    });

    const { agent } = await createLoggedInAgent({
      email: 'session@cvsu.edu.ph',
      password: 'Employee@12345',
    });

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('session@cvsu.edu.ph');

    const badPassChange = await agent
      .patch('/api/auth/change-password')
      .set(CSRF_HEADER)
      .send({ currentPassword: 'WrongPassword1', newPassword: 'NewPassword@123' });
    expect(badPassChange.status).toBe(400);

    const goodPassChange = await agent
      .patch('/api/auth/change-password')
      .set(CSRF_HEADER)
      .send({ currentPassword: 'Employee@12345', newPassword: 'NewPassword@123' });
    expect(goodPassChange.status).toBe(200);

    const logoutRes = await agent.post('/api/auth/logout').set(CSRF_HEADER);
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await agent.get('/api/auth/me');
    expect(afterLogoutMe.status).toBe(401);
  });

  test('POST /api/auth/login enforces rate limit (429 after 10 attempts in the same bucket)', async () => {
    const bucketHeader = {
      ...CSRF_HEADER,
      'x-test-ratelimit-bucket': 'brute-force-bucket-1',
    };

    for (let i = 0; i < 10; i += 1) {
      await request(app)
        .post('/api/auth/login')
        .set(bucketHeader)
        .send({ email: 'victim@cvsu.edu.ph', password: 'WrongPassword123' });
    }

    const eleventhRes = await request(app)
      .post('/api/auth/login')
      .set(bucketHeader)
      .send({ email: 'victim@cvsu.edu.ph', password: 'WrongPassword123' });

    expect(eleventhRes.status).toBe(429);
    expect(eleventhRes.body.success).toBe(false);
  });
});
