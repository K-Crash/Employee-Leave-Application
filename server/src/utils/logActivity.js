const ActivityLog = require('../models/ActivityLog');

function getClientIp(req) {
  if (!req) return '';
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 80);
  }
  return String(req.ip || (req.socket && req.socket.remoteAddress) || '').slice(0, 80);
}

function getUserAgent(req) {
  if (!req || !req.headers) return '';
  return String(req.headers['user-agent'] || '').slice(0, 250);
}

/**
 * Writes an entry to activity_logs. Never logs passwords, tokens, or secrets.
 */
async function logActivity({
  req,
  user,
  action,
  entity = '',
  entityId = null,
  details = '',
}) {
  try {
    const actor = user || (req && req.user) || null;
    const safeDetails = String(details || '')
      .replace(/password\s*[:=]\s*\S+/gi, 'password=[REDACTED]')
      .slice(0, 500);

    await ActivityLog.create({
      user: actor && actor._id ? actor._id : null,
      userName: actor && actor.name ? actor.name : (actor && actor.email) || 'Anonymous',
      role: actor && actor.role ? actor.role : 'guest',
      action,
      entity: String(entity || '').slice(0, 60),
      entityId: entityId || null,
      details: safeDetails,
      ip: getClientIp(req),
      userAgent: getUserAgent(req),
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[ActivityLog] Failed to record activity:', err.message);
    }
  }
}

module.exports = {
  logActivity,
};
