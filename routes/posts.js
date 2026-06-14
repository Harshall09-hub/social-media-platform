const express = require('express');
const multer = require('multer');
const path = require('path');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error('Only image files (jpg, jpeg, png, gif, webp) are allowed'));
  }
});

const resonanceFields = `
  (SELECT COUNT(*) FROM resonances WHERE post_id = p.id AND type = 'fire') as fire_count,
  (SELECT COUNT(*) FROM resonances WHERE post_id = p.id AND type = 'love') as love_count,
  (SELECT COUNT(*) FROM resonances WHERE post_id = p.id AND type = 'calm') as calm_count,
  (SELECT COUNT(*) FROM resonances WHERE post_id = p.id AND type = 'energy') as energy_count,
  (SELECT COUNT(*) FROM resonances WHERE post_id = p.id AND type = 'dream') as dream_count,
  (SELECT COUNT(*) FROM resonances WHERE post_id = p.id) as total_resonance`;

function getUserResonance(userId) {
  return userId ? `(SELECT type FROM resonances WHERE post_id = p.id AND user_id = ${userId}) as user_resonance_type` : 'NULL as user_resonance_type';
}

router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const db = req.app.locals.db;
  const { caption, mood } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'Image is required' });
  }

  const image = '/uploads/' + req.file.filename;
  const result = db.prepare(
    'INSERT INTO posts (user_id, image, caption, mood) VALUES (?, ?, ?, ?)'
  ).run(req.session.userId, image, caption || '', mood || 'chill');

  const post = db.prepare(
    `SELECT p.*, u.username, u.display_name, u.avatar
     FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.id = ?`
  ).get(result.lastInsertRowid);

  db.prepare('UPDATE users SET mood_aura = (SELECT mood FROM posts WHERE user_id = ? GROUP BY mood ORDER BY COUNT(*) DESC LIMIT 1) WHERE id = ?').run(req.session.userId, req.session.userId);

  res.status(201).json({ post });
});

router.get('/feed', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.session.userId;
  const moodFilter = req.query.mood;

  let whereClause = `WHERE (p.user_id = ? OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?))`;
  const params = [userId, userId];

  if (moodFilter && moodFilter !== 'all') {
    whereClause += ` AND p.mood = ?`;
    params.push(moodFilter);
  }

  const posts = db.prepare(
    `SELECT p.*, u.username, u.display_name, u.avatar,
            ${resonanceFields},
            ${getUserResonance(userId)},
            (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     ${whereClause}
     ORDER BY p.created_at DESC
     LIMIT 50`
  ).all(...params);

  res.json({ posts });
});

router.get('/explore', optionalAuth, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.session.userId;

  let query;
  if (userId) {
    query = db.prepare(
      `SELECT p.*, u.username, u.display_name, u.avatar,
              ${resonanceFields},
              ${getUserResonance(userId)},
              (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT 50`
    );
  } else {
    query = db.prepare(
      `SELECT p.*, u.username, u.display_name, u.avatar,
              ${resonanceFields},
              NULL as user_resonance_type,
              (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT 50`
    );
  }

  const posts = query.all();
  res.json({ posts });
});

router.get('/:id', optionalAuth, (req, res) => {
  const db = req.app.locals.db;
  const postId = parseInt(req.params.id);
  const userId = req.session.userId;

  let query;
  if (userId) {
    query = db.prepare(
      `SELECT p.*, u.username, u.display_name, u.avatar,
              ${resonanceFields},
              ${getUserResonance(userId)},
              (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    );
  } else {
    query = db.prepare(
      `SELECT p.*, u.username, u.display_name, u.avatar,
              ${resonanceFields},
              NULL as user_resonance_type,
              (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    );
  }

  const post = userId ? query.get(postId) : query.get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }

  const comments = db.prepare(
    `SELECT c.*, u.username, u.display_name, u.avatar
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ?
     ORDER BY c.created_at ASC`
  ).all(postId);

  res.json({ post, comments });
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const postId = parseInt(req.params.id);

  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }
  if (post.user_id !== req.session.userId) {
    return res.status(403).json({ error: 'Not authorized to delete this post' });
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
  res.json({ message: 'Post deleted successfully' });
});

router.post('/:id/resonate', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const postId = parseInt(req.params.id);
  const userId = req.session.userId;
  const { type } = req.body;

  const validTypes = ['fire', 'love', 'calm', 'energy', 'dream'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'Invalid resonance type' });
  }

  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }

  try {
    db.prepare('DELETE FROM resonances WHERE post_id = ? AND user_id = ?').run(postId, userId);
    db.prepare('INSERT INTO resonances (post_id, user_id, type) VALUES (?, ?, ?)').run(postId, userId, type);

    if (post.user_id !== userId) {
      db.prepare(
        'INSERT INTO notifications (user_id, from_user_id, type, post_id, resonance_type) VALUES (?, ?, ?, ?, ?)'
      ).run(post.user_id, userId, 'resonance', postId, type);
    }

    res.json({ message: 'Resonated', type });
  } catch (e) {
    res.status(500).json({ error: 'Failed to resonate' });
  }
});

router.delete('/:id/resonate', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const postId = parseInt(req.params.id);
  const userId = req.session.userId;

  const result = db.prepare('DELETE FROM resonances WHERE post_id = ? AND user_id = ?').run(postId, userId);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'No resonance found' });
  }
  res.json({ message: 'Resonance removed' });
});

router.post('/:id/comments', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const postId = parseInt(req.params.id);
  const { content } = req.body;

  if (!content || content.trim().length === 0) {
    return res.status(400).json({ error: 'Comment content is required' });
  }

  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }

  const result = db.prepare(
    'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
  ).run(postId, req.session.userId, content);

  const comment = db.prepare(
    `SELECT c.*, u.username, u.display_name, u.avatar
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.id = ?`
  ).get(result.lastInsertRowid);

  if (post.user_id !== req.session.userId) {
    db.prepare(
      'INSERT INTO notifications (user_id, from_user_id, type, post_id) VALUES (?, ?, ?, ?)'
    ).run(post.user_id, req.session.userId, 'comment', postId);
  }

  res.status(201).json({ comment });
});

router.delete('/comments/:id', requireAuth, (req, res) => {
  const db = req.app.locals.db;
  const commentId = parseInt(req.params.id);

  const comment = db.prepare('SELECT user_id, post_id FROM comments WHERE id = ?').get(commentId);
  if (!comment) {
    return res.status(404).json({ error: 'Comment not found' });
  }

  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(comment.post_id);
  if (comment.user_id !== req.session.userId && post.user_id !== req.session.userId) {
    return res.status(403).json({ error: 'Not authorized to delete this comment' });
  }

  db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
  res.json({ message: 'Comment deleted' });
});

module.exports = router;
