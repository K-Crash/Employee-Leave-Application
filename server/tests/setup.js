const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const LeaveType = require('../src/models/LeaveType');
const LeaveApplication = require('../src/models/LeaveApplication');
const ActivityLog = require('../src/models/ActivityLog');

const CSRF_HEADER = { 'X-Requested-With': 'XMLHttpRequest' };

async function clearTestDB() {
  await Promise.all([
    User.deleteMany({}),
    LeaveType.deleteMany({}),
    LeaveApplication.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);
}

async function createLoggedInAgent({ email, password }) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .set(CSRF_HEADER)
    .send({ email, password });
  return { agent, loginRes: res };
}

module.exports = {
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
  ActivityLog,
};
