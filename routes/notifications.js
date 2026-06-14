const express = require('express');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.session.userId;

  const notifications = db.prepare(
    `SELECT n.*, u.username, u.display_name, u.avatar
     FROM notifications n
     JOIN users u ON u.id = n.from_user_id
     WHERE n.user_id = ?
     ORDER BY n.created_at DESC
     LIMIT 50`
  ).all(userId);

  res.json({ notifications });
});

router.get('/unread-count', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.session.userId;

  const result = db.prepare(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0'
  ).get(userId);

  res.json({ count: result.count });
});

router.post('/read', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.session.userId;

  db.prepare(
    'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0'
  ).run(userId);

  res.json({ message: 'All notifications marked as read' });
});

module.exports = router;
