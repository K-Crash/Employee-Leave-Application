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
} = require('./setup');
const { removeUploadedFileIfExists } = require('../src/middleware/upload');

let adminUser;
let empA;
let empB;
let maternityType;

const VALID_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
  'utf8'
);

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
    department: 'Department of Computer Science',
    position: 'Instructor',
    sex: 'Male',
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

describe('Security, Uploads, NoSQL Injection, CSRF, Logs & Reports', () => {
  test('File upload validation: rejects bad MIME/ext (415), spoofed magic bytes (415), oversized >5MB (413), and stores valid PDF with random UUID name', async () => {
    const { agent: empAgent } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });
    const { agent: empBAgent } = await createLoggedInAgent({
      email: empB.email,
      password: 'Employee@12345',
    });
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });

    // 1. Disallowed extension (.exe) -> 415
    const badExtRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(maternityType._id))
      .field('startDate', '2026-11-23')
      .field('endDate', '2026-11-24')
      .field('reason', 'Attempting to upload an executable file.')
      .attach('document', Buffer.from('MZfake-exe'), {
        filename: 'malware.exe',
        contentType: 'application/octet-stream',
      });
    expect(badExtRes.status).toBe(415);

    // 2. Spoofed .pdf extension with plain text magic bytes -> 415
    const spoofedPdfRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(maternityType._id))
      .field('startDate', '2026-11-23')
      .field('endDate', '2026-11-24')
      .field('reason', 'Attempting to upload a spoofed PDF without magic bytes.')
      .attach('document', Buffer.from('This is plain text not a PDF'), {
        filename: 'spoofed.pdf',
        contentType: 'application/pdf',
      });
    expect(spoofedPdfRes.status).toBe(415);

    // 3. Oversized file (> 5 MB) -> 413
    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 2048, 0x25);
    const oversizedRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(maternityType._id))
      .field('startDate', '2026-11-23')
      .field('endDate', '2026-11-24')
      .field('reason', 'Attempting to upload a file larger than 5 MB.')
      .attach('document', oversizedBuffer, {
        filename: 'huge.pdf',
        contentType: 'application/pdf',
      });
    expect(oversizedRes.status).toBe(413);

    // 4. Valid PDF upload -> 201 with random UUID filename
    const validUploadRes = await empAgent
      .post('/api/applications')
      .set(CSRF_HEADER)
      .field('leaveType', String(maternityType._id))
      .field('startDate', '2026-11-23')
      .field('endDate', '2026-11-24')
      .field('reason', 'Valid Maternity Leave application with genuine PDF attachment.')
      .attach('document', VALID_PDF_BUFFER, {
        filename: 'My_Medical_Cert.pdf',
        contentType: 'application/pdf',
      });
    expect(validUploadRes.status).toBe(201);
    const appDoc = validUploadRes.body.data;
    expect(appDoc.originalDocumentName).toBe('My_Medical_Cert.pdf');
    expect(appDoc.documentURL).not.toBe('My_Medical_Cert.pdf');
    expect(appDoc.documentURL).toMatch(/^[0-9a-f-]{36}\.pdf$/i);

    // Direct static request to /uploads/:file is forbidden -> 403
    const directUploadRes = await request(app).get(`/uploads/${appDoc.documentURL}`);
    expect(directUploadRes.status).toBe(403);

    // Owner and Admin can stream document via /api/applications/:id/document -> 200
    const ownerDocRes = await empAgent.get(`/api/applications/${appDoc._id}/document`);
    expect(ownerDocRes.status).toBe(200);
    expect(ownerDocRes.headers['x-content-type-options']).toBe('nosniff');

    const adminDocRes = await adminAgent.get(
      `/api/applications/${appDoc._id}/document`
    );
    expect(adminDocRes.status).toBe(200);

    // Other employee cannot stream document -> 403
    const otherEmpDocRes = await empBAgent.get(
      `/api/applications/${appDoc._id}/document`
    );
    expect(otherEmpDocRes.status).toBe(403);

    removeUploadedFileIfExists(appDoc.documentURL);
  });

  test('NoSQL injection payloads are sanitized/rejected and never bypass login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({
        email: { $gt: '' },
        password: 'Admin@12345',
      });

    expect([400, 401]).toContain(res.status);
    expect(res.body.success).toBe(false);
    expect(JSON.stringify(res.body)).not.toContain('mongodb://');
    expect(res.body.stack).toBeUndefined();
  });

  test('CSRF Guard blocks state-changing requests missing X-Requested-With or from untrusted Origin', async () => {
    const noHeaderRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@cvsu.edu.ph', password: 'Admin@12345' });
    expect(noHeaderRes.status).toBe(403);

    const badOriginRes = await request(app)
      .post('/api/auth/login')
      .set({
        ...CSRF_HEADER,
        Origin: 'https://evil-attacker.example.com',
      })
      .send({ email: 'admin@cvsu.edu.ph', password: 'Admin@12345' });
    expect(badOriginRes.status).toBe(403);
  });

  test('Dashboards, Reports (JSON + CSV), Activity Logs, and 404 handler', async () => {
    const { agent: adminAgent } = await createLoggedInAgent({
      email: adminUser.email,
      password: 'Admin@12345',
    });
    const { agent: empAgent } = await createLoggedInAgent({
      email: empA.email,
      password: 'Employee@12345',
    });

    const empDash = await empAgent.get('/api/dashboard/employee');
    expect(empDash.status).toBe(200);
    expect(empDash.body.data.counts).toBeDefined();

    const adminDash = await adminAgent.get('/api/dashboard/admin');
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.data.totalEmployees).toBeGreaterThanOrEqual(2);

    const reportJson = await adminAgent.get('/api/reports/leaves');
    expect(reportJson.status).toBe(200);
    expect(reportJson.body.data.summary).toBeDefined();

    const reportCsv = await adminAgent.get('/api/reports/leaves?format=csv');
    expect(reportCsv.status).toBe(200);
    expect(reportCsv.headers['content-type']).toContain('text/csv');

    const logsRes = await adminAgent.get('/api/logs');
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.length).toBeGreaterThan(0);

    const empLogsBlocked = await empAgent.get('/api/logs');
    expect(empLogsBlocked.status).toBe(403);

    const unknownRoute = await request(app).get('/api/non-existent-endpoint');
    expect(unknownRoute.status).toBe(404);
    expect(unknownRoute.body.success).toBe(false);
  });
});
