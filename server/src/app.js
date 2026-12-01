const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const env = require('./config/env');
const { createSessionMiddleware } = require('./config/session');
const { apiRateLimiter } = require('./middleware/rateLimiters');
const csrfGuard = require('./middleware/csrfGuard');
const { isOriginAllowed } = require('./middleware/csrfGuard');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const apiRoutes = require('./routes');

const app = express();

if (env.isProd || process.env.VERCEL) {
  app.set('trust proxy', 1);
}

// 1. Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-origin' },
  })
);

// 2. CORS (supports credentials from CLIENT_ORIGIN and local dev origins)
app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Requested-With', 'Accept'],
  })
);

// 3. Body parsers with size limit
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 4. NoSQL Injection Sanitizer (strips $ and . operators from req.body, req.query, req.params)
app.use(mongoSanitize());

// 5. Request logging in development
if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// 6. Explicitly block direct static access to /uploads
app.use('/uploads', (_req, res) => {
  res.status(403).json({
    success: false,
    message:
      'Direct access to uploaded files is forbidden. Use the authorized /api/applications/:id/document endpoint.',
    errors: [],
  });
});

// 7. Server-side session in MongoDB
app.use(createSessionMiddleware());

// 8. Rate limiter & CSRF guard on API routes
app.use('/api', apiRateLimiter, csrfGuard, apiRoutes);

// 9. Unknown /api/* routes return 404 JSON
app.use('/api', notFound);

// 10. Serve built React SPA in production
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (env.isProd && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  app.use(notFound);
}

// 11. Global error handler (never leaks stack traces or DB credentials)
app.use(errorHandler);

module.exports = app;
