const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const defaults = {
  PORT: '5000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/cvsu_leave_system',
  MONGODB_URI_TEST: 'mongodb://127.0.0.1:27017/cvsu_leave_system_test',
  SESSION_SECRET: isTest ? 'test-only-session-secret-cvsu-leave-system-2026' : '',
  SESSION_MAX_AGE_MINUTES: '30',
  CLIENT_ORIGIN: 'http://localhost:5173',
  ALLOW_SELF_REGISTRATION: 'true',
  MAX_UPLOAD_MB: '5',
  SEED_ADMIN_EMAIL: 'admin@cvsu.edu.ph',
  SEED_ADMIN_PASSWORD: 'Admin@12345',
};

function getEnv(key) {
  const val = process.env[key];
  if (val !== undefined && val !== '') return val;
  return defaults[key];
}

const sessionSecret = getEnv('SESSION_SECRET');
const mongoUri = getEnv('MONGODB_URI');
const mongoUriTest = getEnv('MONGODB_URI_TEST');

if (!sessionSecret) {
  console.error(
    '[Startup Error] Missing required environment variable: SESSION_SECRET. Copy server/.env.example to server/.env and set a random secret.'
  );
  process.exit(1);
}

if (
  isProd &&
  (sessionSecret === 'change-this-to-a-long-random-string' || sessionSecret.length < 24)
) {
  console.error(
    '[Startup Error] Refusing to start in production with a default or weak SESSION_SECRET (must be at least 24 characters).'
  );
  process.exit(1);
}

if (!isTest && !mongoUri) {
  console.error('[Startup Error] Missing required environment variable: MONGODB_URI.');
  process.exit(1);
}

const env = {
  nodeEnv,
  isProd,
  isTest,
  port: parseInt(getEnv('PORT'), 10) || 5000,
  mongoUri,
  mongoUriTest,
  activeMongoUri: isTest ? mongoUriTest : mongoUri,
  sessionSecret,
  sessionMaxAgeMinutes: parseInt(getEnv('SESSION_MAX_AGE_MINUTES'), 10) || 30,
  clientOrigin: getEnv('CLIENT_ORIGIN'),
  allowSelfRegistration: getEnv('ALLOW_SELF_REGISTRATION') !== 'false',
  maxUploadMb: parseInt(getEnv('MAX_UPLOAD_MB'), 10) || 5,
  seedAdminEmail: getEnv('SEED_ADMIN_EMAIL'),
  seedAdminPassword: getEnv('SEED_ADMIN_PASSWORD'),
};

module.exports = env;
