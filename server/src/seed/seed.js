const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const LeaveType = require('../models/LeaveType');
const LeaveApplication = require('../models/LeaveApplication');
const ActivityLog = require('../models/ActivityLog');
const { toUtcMidnight } = require('../utils/dateUtils');

const DEMO_EMPLOYEE_PASSWORD = 'Employee@12345';

const LEAVE_TYPES_DATA = [
  {
    typeName: 'Vacation Leave',
    maxDaysPerYear: 15,
    requiresDocument: false,
    isActive: true,
    description:
      'Annual vacation and personal rest leave for CvSU-CEIT faculty and university staff.',
  },
  {
    typeName: 'Sick Leave',
    maxDaysPerYear: 15,
    requiresDocument: false,
    isActive: true,
    description:
      'Leave due to personal illness or medical consultation. Medical certificate is recommended for absences exceeding 3 working days.',
  },
  {
    typeName: 'Special Privilege Leave',
    maxDaysPerYear: 3,
    requiresDocument: false,
    isActive: true,
    description:
      'CSC Special Privilege Leave (up to 3 days per year) for personal milestones, graduations, or domestic emergencies.',
  },
  {
    typeName: 'Maternity Leave',
    maxDaysPerYear: 105,
    requiresDocument: true,
    isActive: true,
    description:
      'Expanded Maternity Leave (RA 11210) of up to 105 days. Requires a medical certificate or clinical abstract.',
  },
  {
    typeName: 'Paternity Leave',
    maxDaysPerYear: 7,
    requiresDocument: true,
    isActive: true,
    description:
      'Paternity Leave (RA 8187) of up to 7 working days. Requires marriage contract and birth/medical certificate.',
  },
  {
    typeName: 'Solo Parent Leave',
    maxDaysPerYear: 7,
    requiresDocument: true,
    isActive: true,
    description:
      'Parental Leave for Solo Parents (RA 8972). Requires a valid Solo Parent ID or certification.',
  },
  {
    typeName: 'Emergency / Calamity Leave',
    maxDaysPerYear: 5,
    requiresDocument: false,
    isActive: true,
    description:
      'Special emergency leave for employees affected by natural calamities or typhoons in Cavite and nearby provinces.',
  },
  {
    typeName: 'Study Leave',
    maxDaysPerYear: 30,
    requiresDocument: true,
    isActive: true,
    description:
      'Academic or graduate research leave for faculty members. Requires endorsement or enrollment proof.',
  },
];

function createSamplePdfFile() {
  const uploadsDir = path.resolve(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const filename = 'seed-sample-supporting-document.pdf';
  const filePath = path.join(uploadsDir, filename);
  const pdfContent = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>
endobj
4 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
5 0 obj
<< /Length 145 >>
stream
BT
/F1 14 Tf
72 700 Td
(Cavite State University - CEIT Leave Supporting Document) Tj
0 -28 Td
/F1 11 Tf
(Verified Medical / Official Attachment for Demo Leave Application.) Tj
ET
endstream
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000229 00000 n 
0000000297 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
493
%%EOF`;
  fs.writeFileSync(filePath, pdfContent, 'utf8');
  return filename;
}

async function upsertUser(userData) {
  let user = await User.findOne({ email: userData.email.toLowerCase() }).select('+password');
  if (!user) {
    user = new User(userData);
  } else {
    user.name = userData.name;
    user.role = userData.role;
    user.department = userData.department;
    user.position = userData.position;
    user.isActive = userData.isActive !== undefined ? userData.isActive : true;
    user.password = userData.password;
  }
  await user.save();
  return user;
}

function getWeekdayDateOffset(baseDate, dayOffset) {
  const d = new Date(baseDate.getTime());
  d.setUTCDate(d.getUTCDate() + dayOffset);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return toUtcMidnight(d);
}

async function runSeed({ force = false } = {}) {
  const cliForce = process.argv.includes('--force') || force;
  if (env.isProd && !cliForce) {
    console.error(
      '[Seed Refused] Refusing to run seed in production environment without --force flag.'
    );
    process.exit(1);
  }

  await connectDB();

  // 1. Upsert Leave Types
  const leaveTypesByName = {};
  for (const lt of LEAVE_TYPES_DATA) {
    const doc = await LeaveType.findOneAndUpdate(
      { typeName: lt.typeName },
      { $set: lt },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    leaveTypesByName[lt.typeName] = doc;
  }

  // 2. Upsert Admin & Employees
  const adminUser = await upsertUser({
    name: "CEIT Dean's Office Administrator",
    email: env.seedAdminEmail || 'admin@cvsu.edu.ph',
    password: env.seedAdminPassword || 'Admin@12345',
    role: 'admin',
    department: "CEIT Dean's Office",
    position: 'Administrator',
    isActive: true,
  });

  const juan = await upsertUser({
    name: 'Dr. Juan Dela Cruz',
    email: 'juan.delacruz@cvsu.edu.ph',
    password: DEMO_EMPLOYEE_PASSWORD,
    role: 'employee',
    department: 'Department of Information Technology',
    position: 'Professor',
    isActive: true,
  });

  const maria = await upsertUser({
    name: 'Engr. Maria Clara Santos',
    email: 'maria.santos@cvsu.edu.ph',
    password: DEMO_EMPLOYEE_PASSWORD,
    role: 'employee',
    department: 'Department of Computer, Electronics, and Electrical Engineering',
    position: 'Instructor',
    isActive: true,
  });

  const roberto = await upsertUser({
    name: 'Roberto Reyes',
    email: 'roberto.reyes@cvsu.edu.ph',
    password: DEMO_EMPLOYEE_PASSWORD,
    role: 'employee',
    department: 'CEIT Administrative & Laboratory Services',
    position: 'Staff',
    isActive: true,
  });

  const angela = await upsertUser({
    name: 'Prof. Angela Mendoza',
    email: 'angela.mendoza@cvsu.edu.ph',
    password: DEMO_EMPLOYEE_PASSWORD,
    role: 'employee',
    department: 'Department of Civil and Architectural Engineering',
    position: 'Instructor',
    isActive: true,
  });

  // 3. Create Sample Supporting Document & Sample Applications (idempotent reset for seeded users)
  const samplePdfFilename = createSamplePdfFile();

  await LeaveApplication.deleteMany({
    applicant: { $in: [juan._id, maria._id, roberto._id, angela._id] },
  });

  const today = toUtcMidnight(new Date());

  const sampleApps = [
    // Juan Dela Cruz: 1 Approved Vacation, 1 Pending Study Leave, 1 Rejected Special Privilege
    {
      applicant: juan._id,
      leaveType: leaveTypesByName['Vacation Leave']._id,
      startDate: getWeekdayDateOffset(today, -14),
      endDate: getWeekdayDateOffset(today, -12),
      reason:
        'Scheduled family trip and personal wellness break in Tagaytay after midterm grading.',
      status: 'Approved',
      adminRemarks:
        'Approved by the CEIT Dean. Classes and laboratory sessions have an assigned substitute.',
      reviewedBy: adminUser._id,
      reviewedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      documentURL: '',
      originalDocumentName: '',
    },
    {
      applicant: juan._id,
      leaveType: leaveTypesByName['Study Leave']._id,
      startDate: getWeekdayDateOffset(today, 7),
      endDate: getWeekdayDateOffset(today, 9),
      reason:
        'Attending CHED-endorsed Artificial Intelligence & Cybersecurity Research Colloquium in Manila.',
      status: 'Pending',
      adminRemarks: '',
      documentURL: samplePdfFilename,
      originalDocumentName: 'CHED_Colloquium_Endorsement_DelaCruz.pdf',
    },
    {
      applicant: juan._id,
      leaveType: leaveTypesByName['Special Privilege Leave']._id,
      startDate: getWeekdayDateOffset(today, -22),
      endDate: getWeekdayDateOffset(today, -22),
      reason:
        'Attending a personal civil service appointment at the regional office in Dasmariñas.',
      status: 'Rejected',
      adminRemarks:
        'Declined due to conflict with scheduled BSIT accreditation panel visit on that date.',
      reviewedBy: adminUser._id,
      reviewedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      documentURL: '',
      originalDocumentName: '',
    },

    // Maria Clara Santos: 1 Approved Sick Leave, 1 Pending Vacation Leave
    {
      applicant: maria._id,
      leaveType: leaveTypesByName['Sick Leave']._id,
      startDate: getWeekdayDateOffset(today, -7),
      endDate: getWeekdayDateOffset(today, -6),
      reason:
        'Recovering from acute viral influenza with physician-advised bed rest for two working days.',
      status: 'Approved',
      adminRemarks: 'Verified medical note on file. Get well soon.',
      reviewedBy: adminUser._id,
      reviewedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      documentURL: samplePdfFilename,
      originalDocumentName: 'Medical_Certificate_Santos.pdf',
    },
    {
      applicant: maria._id,
      leaveType: leaveTypesByName['Vacation Leave']._id,
      startDate: getWeekdayDateOffset(today, 14),
      endDate: getWeekdayDateOffset(today, 16),
      reason:
        'Annual family reunion and provincial visit in Batangas after submission of syllabi.',
      status: 'Pending',
      adminRemarks: '',
      documentURL: '',
      originalDocumentName: '',
    },

    // Roberto Reyes: 1 Pending Emergency Leave, 1 Approved Special Privilege Leave (On Leave Today!)
    {
      applicant: roberto._id,
      leaveType: leaveTypesByName['Special Privilege Leave']._id,
      startDate: today,
      endDate: today,
      reason:
        'Attending daughter’s recognition ceremony and school assembly in Indang, Cavite.',
      status: 'Approved',
      adminRemarks: 'Approved. Laboratory technician coverage arranged for today.',
      reviewedBy: adminUser._id,
      reviewedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      documentURL: '',
      originalDocumentName: '',
    },
    {
      applicant: roberto._id,
      leaveType: leaveTypesByName['Emergency / Calamity Leave']._id,
      startDate: getWeekdayDateOffset(today, 3),
      endDate: getWeekdayDateOffset(today, 4),
      reason:
        'Roof and electrical repair at residence in Naic following heavy monsoon damage.',
      status: 'Pending',
      adminRemarks: '',
      documentURL: '',
      originalDocumentName: '',
    },

    // Angela Mendoza: 1 Rejected Vacation Leave, 1 Pending Solo Parent Leave
    {
      applicant: angela._id,
      leaveType: leaveTypesByName['Solo Parent Leave']._id,
      startDate: getWeekdayDateOffset(today, 10),
      endDate: getWeekdayDateOffset(today, 11),
      reason:
        'Accompanying child for scheduled pediatric specialist checkup and developmental assessment.',
      status: 'Pending',
      adminRemarks: '',
      documentURL: samplePdfFilename,
      originalDocumentName: 'Solo_Parent_ID_Mendoza.pdf',
    },
  ];

  const createdApps = [];
  for (const appData of sampleApps) {
    const app = await LeaveApplication.create(appData);
    createdApps.push(app);
  }

  // 4. Create initial Activity Logs so the admin logs table is populated
  await ActivityLog.deleteMany({});
  await ActivityLog.insertMany([
    {
      user: adminUser._id,
      userName: adminUser.name,
      role: 'admin',
      action: 'LOGIN_SUCCESS',
      entity: 'User',
      entityId: adminUser._id,
      details: 'Administrator signed in to the CvSU-CEIT Leave Application System.',
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SeedScript/1.0',
    },
    {
      user: juan._id,
      userName: juan.name,
      role: 'employee',
      action: 'LEAVE_SUBMITTED',
      entity: 'LeaveApplication',
      entityId: createdApps[1]._id,
      details: 'Submitted Study Leave application (CHED Research Colloquium).',
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SeedScript/1.0',
    },
    {
      user: adminUser._id,
      userName: adminUser.name,
      role: 'admin',
      action: 'LEAVE_APPROVED',
      entity: 'LeaveApplication',
      entityId: createdApps[0]._id,
      details: `Approved Vacation Leave for ${juan.name}.`,
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SeedScript/1.0',
    },
    {
      user: adminUser._id,
      userName: adminUser.name,
      role: 'admin',
      action: 'LEAVE_REJECTED',
      entity: 'LeaveApplication',
      entityId: createdApps[2]._id,
      details: `Rejected Special Privilege Leave for ${juan.name} with remarks.`,
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SeedScript/1.0',
    },
  ]);

  console.log('\n====================================================================');
  console.log(' CvSU-CEIT Leave Application System — Database Seed Complete');
  console.log('====================================================================');
  console.log(`Leave Types Seeded       : ${Object.keys(leaveTypesByName).length}`);
  console.log(`Leave Applications Seeded: ${createdApps.length}`);
  console.log('--------------------------------------------------------------------');
  console.log('DEMO CREDENTIALS (FOR DEVELOPMENT / ACADEMIC EVALUATION ONLY):');
  console.log(
    `  [Admin]    ${adminUser.email.padEnd(28)} | Password: ${
      env.seedAdminPassword || 'Admin@12345'
    }`
  );
  console.log(
    `  [Employee] ${juan.email.padEnd(28)} | Password: ${DEMO_EMPLOYEE_PASSWORD} (Professor - DIT)`
  );
  console.log(
    `  [Employee] ${maria.email.padEnd(28)} | Password: ${DEMO_EMPLOYEE_PASSWORD} (Instructor - DCEEE)`
  );
  console.log(
    `  [Employee] ${roberto.email.padEnd(28)} | Password: ${DEMO_EMPLOYEE_PASSWORD} (Staff - Admin/Lab)`
  );
  console.log(
    `  [Employee] ${angela.email.padEnd(28)} | Password: ${DEMO_EMPLOYEE_PASSWORD} (Instructor - DCAE)`
  );
  console.log('====================================================================\n');
}

if (require.main === module) {
  runSeed()
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}

module.exports = { runSeed };
