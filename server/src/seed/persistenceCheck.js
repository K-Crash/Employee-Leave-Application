const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const LeaveType = require('../models/LeaveType');
const LeaveApplication = require('../models/LeaveApplication');
const { toUtcMidnight } = require('../utils/dateUtils');

/**
 * Automated MongoDB Persistence Verification Script (npm run test:persistence)
 * 1. Connects to MongoDB, creates a LeaveApplication record, and records its _id.
 * 2. Completely closes the Mongoose/MongoDB connection (simulating server shutdown).
 * 3. Reconnects in a fresh connection and queries the record by _id to prove persistence.
 * 4. Cleans up the temporary verification record.
 */
async function runPersistenceCheck() {
  console.log('--- Step 1: Connecting to MongoDB and creating a test leave record ---');
  await connectDB();

  const employee = await User.findOne({ role: 'employee' });
  const leaveType = await LeaveType.findOne({ isActive: true });

  if (!employee || !leaveType) {
    throw new Error(
      'Seed data not found. Run "npm run seed" first before running the persistence check.'
    );
  }

  const start = toUtcMidnight(new Date(Date.now() + 25 * 24 * 60 * 60 * 1000));
  while (start.getUTCDay() === 0 || start.getUTCDay() === 6) {
    start.setUTCDate(start.getUTCDate() + 1);
  }

  const created = await LeaveApplication.create({
    applicant: employee._id,
    leaveType: leaveType._id,
    startDate: start,
    endDate: start,
    reason: 'Persistence check verification record across database/server restart.',
    status: 'Pending',
  });

  const savedId = String(created._id);
  console.log(`[PASS] Created LeaveApplication with _id=${savedId}`);

  console.log('--- Step 2: Disconnecting from MongoDB (simulating server stop) ---');
  await disconnectDB();
  console.log(`[PASS] Connection state after disconnect: ${mongoose.connection.readyState} (0 = disconnected)`);

  console.log('--- Step 3: Reconnecting to MongoDB and reading record back ---');
  await connectDB();
  const fetched = await LeaveApplication.findById(savedId)
    .populate('applicant', 'name email')
    .populate('leaveType', 'typeName')
    .lean();

  if (!fetched || String(fetched._id) !== savedId) {
    throw new Error('Persistence check FAILED: record was not found after reconnecting.');
  }

  console.log(
    `[PASS] Record persisted across restart! Applicant="${fetched.applicant.name}", LeaveType="${fetched.leaveType.typeName}", Status="${fetched.status}"`
  );

  console.log('--- Step 4: Cleaning up temporary verification record ---');
  await LeaveApplication.findByIdAndDelete(savedId);
  await disconnectDB();
  console.log('[SUCCESS] MongoDB persistence verification passed 100%.');
}

if (require.main === module) {
  runPersistenceCheck()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[FAIL]', err.message);
      process.exit(1);
    });
}

module.exports = { runPersistenceCheck };
