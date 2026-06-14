const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');

const db = new Database(path.join(__dirname, 'data.db'));
db.pragma('foreign_keys = ON');

const moods = ['happy', 'chill', 'intense', 'dreamy', 'melancholy', 'energetic'];
const resonanceTypes = ['fire', 'love', 'calm', 'energy', 'dream'];

function seed() {
  console.log('Seeding database...');

  db.exec('DELETE FROM notifications');
  db.exec('DELETE FROM resonances');
  db.exec('DELETE FROM follows');
  db.exec('DELETE FROM comments');
  db.exec('DELETE FROM posts');
  db.exec('DELETE FROM users');
  console.log('  Cleared existing data');

  const users = [
    { username: 'alex', email: 'alex@test.com', password: 'password123', display_name: 'Alex Johnson', bio: 'Photographer & traveler ✈️' },
    { username: 'sam', email: 'sam@test.com', password: 'password123', display_name: 'Sam Rivera', bio: 'Digital artist | Tech enthusiast' },
    { username: 'jordan', email: 'jordan@test.com', password: 'password123', display_name: 'Jordan Lee', bio: 'Nature lover 🌿 | Coffee addict ☕' },
    { username: 'taylor', email: 'taylor@test.com', password: 'password123', display_name: 'Taylor Smith', bio: 'Software developer by day, chef by night' },
    { username: 'morgan', email: 'morgan@test.com', password: 'password123', display_name: 'Morgan Chen', bio: 'Music producer & vinyl collector' },
  ];

  const insertUser = db.prepare(
    'INSERT OR IGNORE INTO users (username, email, password_hash, display_name, bio) VALUES (?, ?, ?, ?, ?)'
  );

  const userIds = [];
  for (const u of users) {
    const hash = bcrypt.hashSync(u.password, 10);
    const result = insertUser.run(u.username, u.email, hash, u.display_name, u.bio);
    if (result.changes > 0) {
      userIds.push(result.lastInsertRowid);
      console.log(`  Created user: ${u.username}`);
    } else {
      const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(u.username);
      userIds.push(existing.id);
      console.log(`  User exists: ${u.username}`);
    }
  }

  const imageIds = [1, 10, 100, 155, 180, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650];
  const imageUrls = imageIds.map(id => `https://picsum.photos/id/${id}/800/800`);

  const captions = [
    'Golden hour never disappoints ✨',
    'Weekend vibes only 🌴',
    'New beginnings 🌅',
    'City lights and late nights 🌃',
    'Nature is the ultimate artist 🎨',
    'Coffee and code ☕💻',
    'Adventure awaits 🏔️',
    'Simple pleasures 🌸',
    'Making memories 📸',
    'Chasing sunsets 🌇',
    'Good energy only ✌️',
    'Living my best life 🚀',
    'Creative corner 🎧',
    'Fresh start Monday 💪',
    'Weekend warrior 🏄',
  ];

  const insertPost = db.prepare(
    'INSERT OR IGNORE INTO posts (user_id, image, caption, mood) VALUES (?, ?, ?, ?)'
  );

  const postIds = [];
  for (let i = 0; i < 15; i++) {
    const userIdx = i % userIds.length;
    const imgUrl = imageUrls[i % imageUrls.length];
    const caption = captions[i % captions.length];
    const mood = moods[i % moods.length];
    const result = insertPost.run(userIds[userIdx], imgUrl, caption, mood);
    if (result.changes > 0) {
      postIds.push(result.lastInsertRowid);
    }
  }
  console.log(`  Created ${postIds.length} posts with moods`);

  for (const uid of userIds) {
    const userMoods = postIds.filter((_, i) => i % userIds.length === userIds.indexOf(uid))
      .map((_, i) => moods[i % moods.length]);
    const dominant = userMoods.length > 0 ? userMoods[0] : 'chill';
    db.prepare('UPDATE users SET mood_aura = ? WHERE id = ?').run(dominant, uid);
  }

  const comments = [
    'Amazing shot! 🔥',
    'Love this! 😍',
    'Where was this taken?',
    'So beautiful!',
    'Great composition!',
    'This is incredible!',
    'Keep it up! 🙌',
    'Stunning!',
    'Perfect lighting!',
    'Can\'t wait to visit!',
  ];

  const insertComment = db.prepare(
    'INSERT OR IGNORE INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
  );

  let commentCount = 0;
  for (const postId of postIds) {
    const numComments = Math.floor(Math.random() * 4) + 1;
    for (let j = 0; j < numComments; j++) {
      const userIdx = Math.floor(Math.random() * userIds.length);
      const commentIdx = Math.floor(Math.random() * comments.length);
      const result = insertComment.run(postId, userIds[userIdx], comments[commentIdx]);
      if (result.changes > 0) {
        commentCount++;
        const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(postId);
        if (post.user_id !== userIds[userIdx]) {
          db.prepare(
            'INSERT INTO notifications (user_id, from_user_id, type, post_id) VALUES (?, ?, ?, ?)'
          ).run(post.user_id, userIds[userIdx], 'comment', postId);
        }
      }
    }
  }
  console.log(`  Created ${commentCount} comments`);

  const insertResonance = db.prepare(
    'INSERT OR IGNORE INTO resonances (post_id, user_id, type) VALUES (?, ?, ?)'
  );

  let resonanceCount = 0;
  for (const postId of postIds) {
    const numResonances = Math.floor(Math.random() * 4) + 1;
    const shuffled = [...userIds].sort(() => Math.random() - 0.5).slice(0, numResonances);
    for (const uid of shuffled) {
      const type = resonanceTypes[Math.floor(Math.random() * resonanceTypes.length)];
      const result = insertResonance.run(postId, uid, type);
      if (result.changes > 0) {
        resonanceCount++;
        const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(postId);
        if (post.user_id !== uid) {
          db.prepare(
            'INSERT INTO notifications (user_id, from_user_id, type, post_id, resonance_type) VALUES (?, ?, ?, ?, ?)'
          ).run(post.user_id, uid, 'resonance', postId, type);
        }
      }
    }
  }
  console.log(`  Created ${resonanceCount} resonances`);

  const insertFollow = db.prepare(
    'INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)'
  );

  let followCount = 0;
  for (const followerId of userIds) {
    for (const followingId of userIds) {
      if (followerId !== followingId && Math.random() > 0.4) {
        const result = insertFollow.run(followerId, followingId);
        if (result.changes > 0) {
          followCount++;
          db.prepare(
            'INSERT INTO notifications (user_id, from_user_id, type) VALUES (?, ?, ?)'
          ).run(followingId, followerId, 'follow');
        }
      }
    }
  }
  console.log(`  Created ${followCount} follows`);
  console.log('Done!');
}

seed();
