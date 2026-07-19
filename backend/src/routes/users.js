const express = require('express');
const pool = require('../config/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/search?q=term  (must be before /:username route)
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ users: [] });

    const result = await pool.query(
      `SELECT id, username, full_name, avatar_url, bio
       FROM users
       WHERE username ILIKE $1 OR full_name ILIKE $1
       ORDER BY username ASC
       LIMIT 20`,
      [`%${q}%`]
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while searching users.' });
  }
});

// GET /api/users/:username - public profile with stats
router.get('/:username', optionalAuth, async (req, res) => {
  try {
    const { username } = req.params;
    const userResult = await pool.query(
      'SELECT id, username, full_name, bio, avatar_url, created_at FROM users WHERE username = $1',
      [username]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const user = userResult.rows[0];

    const [followers, following, posts] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM follows WHERE following_id = $1', [user.id]),
      pool.query('SELECT COUNT(*) FROM follows WHERE follower_id = $1', [user.id]),
      pool.query('SELECT COUNT(*) FROM posts WHERE user_id = $1', [user.id]),
    ]);

    let isFollowing = false;
    if (req.user) {
      const check = await pool.query(
        'SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2',
        [req.user.id, user.id]
      );
      isFollowing = check.rows.length > 0;
    }

    res.json({
      user: {
        ...user,
        followers_count: Number(followers.rows[0].count),
        following_count: Number(following.rows[0].count),
        posts_count: Number(posts.rows[0].count),
        is_following: isFollowing,
        is_self: req.user ? req.user.id === user.id : false,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while fetching profile.' });
  }
});

// PUT /api/users/me - update own profile
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { full_name, bio, avatar_url } = req.body;
    const result = await pool.query(
      `UPDATE users SET
         full_name = COALESCE($1, full_name),
         bio = COALESCE($2, bio),
         avatar_url = COALESCE($3, avatar_url)
       WHERE id = $4
       RETURNING id, username, email, full_name, bio, avatar_url, created_at`,
      [full_name, bio, avatar_url, req.user.id]
    );
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while updating profile.' });
  }
});

// POST /api/users/:id/follow
router.post('/:id/follow', requireAuth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }
    const targetExists = await pool.query('SELECT id FROM users WHERE id = $1', [targetId]);
    if (targetExists.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    await pool.query(
      `INSERT INTO follows (follower_id, following_id) VALUES ($1, $2)
       ON CONFLICT (follower_id, following_id) DO NOTHING`,
      [req.user.id, targetId]
    );
    res.json({ message: 'Followed successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while following user.' });
  }
});

// DELETE /api/users/:id/follow
router.delete('/:id/follow', requireAuth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    await pool.query(
      'DELETE FROM follows WHERE follower_id = $1 AND following_id = $2',
      [req.user.id, targetId]
    );
    res.json({ message: 'Unfollowed successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while unfollowing user.' });
  }
});

// GET /api/users/:id/followers
router.get('/:id/followers', async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const result = await pool.query(
      `SELECT u.id, u.username, u.full_name, u.avatar_url
       FROM follows f JOIN users u ON u.id = f.follower_id
       WHERE f.following_id = $1 ORDER BY f.created_at DESC`,
      [targetId]
    );
    res.json({ followers: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while fetching followers.' });
  }
});

// GET /api/users/:id/following
router.get('/:id/following', async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const result = await pool.query(
      `SELECT u.id, u.username, u.full_name, u.avatar_url
       FROM follows f JOIN users u ON u.id = f.following_id
       WHERE f.follower_id = $1 ORDER BY f.created_at DESC`,
      [targetId]
    );
    res.json({ following: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while fetching following list.' });
  }
});

module.exports = router;
