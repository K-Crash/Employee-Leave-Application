const { connectDB } = require('../server/src/config/db');
const app = require('../server/src/app');

module.exports = async function vercelHandler(req, res) {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error(
      '[Vercel API Error] Database connection failed:',
      err && err.message ? err.message : 'Unknown error'
    );
    return res.status(500).json({
      success: false,
      message: 'Database connection unavailable. Please try again later.',
      errors: [],
    });
  }
};
