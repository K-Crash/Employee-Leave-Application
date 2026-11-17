const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(
        `[CvSU Leave API] Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
      );
    });
  } catch (err) {
    console.error('[Startup Failure] Could not start server:', err.message);
    process.exit(1);
  }
}

startServer();
