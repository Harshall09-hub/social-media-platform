function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function optionalAuth(req, res, next) {
  if (req.session.userId) {
    const db = req.app.locals.db;
    const user = db.prepare('SELECT id, username, display_name, avatar FROM users WHERE id = ?').get(req.session.userId);
    if (user) {
      req.user = user;
    }
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
