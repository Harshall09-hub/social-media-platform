const express = require('express');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/search', (req, res) => {
  const { q } = req.query;
  const db = req.app.locals.db;

  if (!q || q.trim().length === 0) {
    return res.json({ users: [] });
  }

  const users = db.prepare(
    'SELECT id, username, display_name, avatar FROM users WHERE username LIKE ? OR display_name LIKE ? LIMIT 20'
  ).all(`%${q}%`, `%${q}%`);

  res.json({ users });
});

router.get('/:username', (req, res) => {
  const { username } = req.params;
  const db = req.app.locals.db;

  const user = db.prepare(
    'SELECT id, username, email, display_name, bio, avatar, mood_aura, created_at FROM users WHERE username = ?'
  ).get(username);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const postCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ?').get(user.id).count;
  const followerCount = db.prepare('SELECT COUNT(*) as count FROM follows WHERE following_id = ?').get(user.id).count;
  const followingCount = db.prepare('SELECT COUNT(*) as count FROM follows WHERE follower_id = ?').get(user.id).count;

  const totalResonances = db.prepare(
    `SELECT COUNT(*) as count FROM resonances r JOIN posts p ON p.id = r.post_id WHERE p.user_id = ?`
  ).get(user.id).count;

  const resonanceBreakdown = db.prepare(
    `SELECT r.type, COUNT(*) as count FROM resonances r JOIN posts p ON p.id = r.post_id WHERE p.user_id = ? GROUP BY r.type`
  ).all(user.id);

  const moodDistribution = db.prepare(
    `SELECT mood, COUNT(*) as count FROM posts WHERE user_id = ? GROUP BY mood ORDER BY count DESC`
  ).all(user.id);

  let isFollowing = false;
  if (req.session.userId && req.session.userId !== user.id) {
    const follow = db.prepare(
      'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?'
    ).get(req.session.userId, user.id);
    isFollowing = !!follow;
  }

  res.json({
    user,
    stats: { postCount, followerCount, followingCount, totalResonances, resonanceBreakdown, moodDistribution },
    isFollowing
  });
});

router.put('/profile', requireAuth, (req, res) => {
  const { display_name, bio, avatar } = req.body;
  const db = req.app.locals.db;
  const userId = req.session.userId;

  db.prepare('UPDATE users SET display_name = ?, bio = ?, avatar = ? WHERE id = ?')
    .run(display_name || '', bio || '', avatar || '', userId);

  const dominantMood = db.prepare(
    `SELECT mood FROM posts WHERE user_id = ? GROUP BY mood ORDER BY COUNT(*) DESC LIMIT 1`
  ).get(userId);

  if (dominantMood) {
    db.prepare('UPDATE users SET mood_aura = ? WHERE id = ?').run(dominantMood.mood, userId);
  }

  const user = db.prepare('SELECT id, username, email, display_name, bio, avatar, mood_aura, created_at FROM users WHERE id = ?').get(userId);
  res.json({ user });
});

router.get('/:id/mood-distribution', (req, res) => {
  const db = req.app.locals.db;
  const userId = parseInt(req.params.id);

  const distribution = db.prepare(
    `SELECT mood, COUNT(*) as count FROM posts WHERE user_id = ? GROUP BY mood ORDER BY count DESC`
  ).all(userId);

  res.json({ distribution });
});

router.post('/:id/follow', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const followerId = req.session.userId;
  const followingId = parseInt(req.params.id);

  if (followerId === followingId) {
    return res.status(400).json({ error: 'Cannot follow yourself' });
  }

  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(followingId);
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }

  try {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(followerId, followingId);
    db.prepare(
      'INSERT INTO notifications (user_id, from_user_id, type) VALUES (?, ?, ?)'
    ).run(followingId, followerId, 'follow');
    res.json({ message: 'Followed successfully' });
  } catch (e) {
    res.status(409).json({ error: 'Already following this user' });
  }
});

router.delete('/:id/follow', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const followerId = req.session.userId;
  const followingId = parseInt(req.params.id);

  const result = db.prepare(
    'DELETE FROM follows WHERE follower_id = ? AND following_id = ?'
  ).run(followerId, followingId);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Not following this user' });
  }
  res.json({ message: 'Unfollowed successfully' });
});

router.get('/:id/followers', (req, res) => {
  const db = req.app.locals.db;
  const userId = parseInt(req.params.id);

  const followers = db.prepare(
    `SELECT u.id, u.username, u.display_name, u.avatar
     FROM follows f JOIN users u ON u.id = f.follower_id
     WHERE f.following_id = ? ORDER BY f.created_at DESC`
  ).all(userId);

  res.json({ followers });
});

router.get('/:id/following', (req, res) => {
  const db = req.app.locals.db;
  const userId = parseInt(req.params.id);

  const following = db.prepare(
    `SELECT u.id, u.username, u.display_name, u.avatar
     FROM follows f JOIN users u ON u.id = f.following_id
     WHERE f.follower_id = ? ORDER BY f.created_at DESC`
  ).all(userId);

  res.json({ following });
});

module.exports = router;
