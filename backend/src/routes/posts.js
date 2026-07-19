const express = require('express');
const pool = require('../config/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const POST_SELECT = `
  SELECT
    p.id, p.content, p.image_url, p.created_at,
    u.id AS user_id, u.username, u.full_name, u.avatar_url,
    COUNT(DISTINCT l.id) AS likes_count,
    COUNT(DISTINCT c.id) AS comments_count
`;

async function attachLikedByMe(posts, userId) {
  if (!userId || posts.length === 0) return posts;
  const ids = posts.map((p) => p.id);
  const liked = await pool.query(
    'SELECT post_id FROM likes WHERE user_id = $1 AND post_id = ANY($2)',
    [userId, ids]
  );
  const likedSet = new Set(liked.rows.map((r) => r.post_id));
  return posts.map((p) => ({ ...p, liked_by_me: likedSet.has(p.id) }));
}

// GET /api/posts - global feed (paginated)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `${POST_SELECT}
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       GROUP BY p.id, u.id
       ORDER BY p.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const posts = await attachLikedByMe(result.rows, req.user?.id);
    res.json({ posts, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while loading feed.' });
  }
});

// GET /api/posts/following - posts from people the current user follows
router.get('/following', requireAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `${POST_SELECT}
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.user_id IN (
         SELECT following_id FROM follows WHERE follower_id = $1
       )
       GROUP BY p.id, u.id
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    const posts = await attachLikedByMe(result.rows, req.user.id);
    res.json({ posts, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while loading following feed.' });
  }
});

// GET /api/posts/user/:userId - posts by a specific user
router.get('/user/:userId', optionalAuth, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    const result = await pool.query(
      `${POST_SELECT}
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.user_id = $1
       GROUP BY p.id, u.id
       ORDER BY p.created_at DESC`,
      [userId]
    );
    const posts = await attachLikedByMe(result.rows, req.user?.id);
    res.json({ posts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while loading user posts.' });
  }
});

// GET /api/posts/:id - single post
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `${POST_SELECT}
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.id = $1
       GROUP BY p.id, u.id`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const posts = await attachLikedByMe(result.rows, req.user?.id);
    res.json({ post: posts[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while loading post.' });
  }
});

// POST /api/posts - create a post
router.post('/', requireAuth, async (req, res) => {
  try {
    const { content, image_url } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Post content cannot be empty.' });
    }
    if (content.length > 2000) {
      return res.status(400).json({ error: 'Post content is too long (max 2000 characters).' });
    }
    const result = await pool.query(
      `INSERT INTO posts (user_id, content, image_url) VALUES ($1, $2, $3)
       RETURNING id, content, image_url, created_at`,
      [req.user.id, content.trim(), image_url || '']
    );
    res.status(201).json({
      post: { ...result.rows[0], likes_count: 0, comments_count: 0, liked_by_me: false,
        user_id: req.user.id, username: req.user.username },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while creating post.' });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT user_id FROM posts WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (result.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }
    await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while deleting post.' });
  }
});

// POST /api/posts/:id/like
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO likes (post_id, user_id) VALUES ($1, $2)
       ON CONFLICT (post_id, user_id) DO NOTHING`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Post liked.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while liking post.' });
  }
});

// DELETE /api/posts/:id/like
router.delete('/:id/like', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM likes WHERE post_id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ message: 'Post unliked.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while unliking post.' });
  }
});

module.exports = router;
