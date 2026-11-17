const session = require('express-session');
const MongoStore = require('connect-mongo');
const env = require('./env');

let activeStore = null;

function createSessionMiddleware() {
  const maxAgeMs = env.sessionMaxAgeMinutes * 60 * 1000;

  activeStore = MongoStore.create({
    mongoUrl: env.activeMongoUri,
    collectionName: 'sessions',
    ttl: Math.ceil(maxAgeMs / 1000),
    autoRemove: 'native',
  });

  return session({
    name: 'cvsu.leave.sid',
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store: activeStore,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: maxAgeMs,
    },
  });
}

async function closeSessionStore() {
  if (activeStore && typeof activeStore.close === 'function') {
    await activeStore.close();
  }
}

module.exports = { createSessionMiddleware, closeSessionStore };
