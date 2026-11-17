const mongoose = require('mongoose');
const env = require('./env');
const { closeSessionStore } = require('./session');

mongoose.set('strictQuery', true);

async function connectDB(customUri) {
  const uri = customUri || env.activeMongoUri;
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(uri, {
    autoIndex: true,
  });
  if (!env.isTest) {
    console.log('[MongoDB] Connected successfully to database.');
  }
  return mongoose.connection;
}

async function disconnectDB() {
  await closeSessionStore();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
