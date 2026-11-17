const session = require('express-session');
const MongoStore = require('connect-mongo');
const env = require('./env');

function createSessionMiddleware() {
  const maxAgeMs = env.sessionMaxAgeMinutes * 60 * 1000;

  return session({
    name: 'cvsu.leave.sid',
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store: MongoStore.create({
      mongoUrl: env.activeMongoUri,
      collectionName: 'sessions',
      ttl: Math.ceil(maxAgeMs / 1000),
      autoRemove: 'native',
    }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: maxAgeMs,
    },
  });
}

module.exports = { createSessionMiddleware };
