const mongoose = require('mongoose');
const env = require('./env');
const { closeSessionStore } = require('./session');

mongoose.set('strictQuery', true);

let connectionPromise = null;

async function connectDB(customUri) {
  const uri = customUri || env.activeMongoUri;
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, {
        autoIndex: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        if (!env.isTest) {
          console.log('[MongoDB] Connected successfully to database.');
        }
        return conn.connection;
      })
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }

  return connectionPromise;
}

async function disconnectDB() {
  connectionPromise = null;
  await closeSessionStore();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
