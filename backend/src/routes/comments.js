const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/comments/post/:postId - list comments for a post
router.get('/post/:postId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.content, c.created_at,
              u.id AS user_id, u.username, u.full_name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC`,
      [req.params.postId]
    );
    res.json({ comments: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while loading comments.' });
  }
});

// POST /api/comments/post/:postId - add a comment
router.post('/post/:postId', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }
    if (content.length > 500) {
      return res.status(400).json({ error: 'Comment is too long (max 500 characters).' });
    }

    const postCheck = await pool.query('SELECT id FROM posts WHERE id = $1', [req.params.postId]);
    if (postCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const result = await pool.query(
      `INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3)
       RETURNING id, content, created_at`,
      [req.params.postId, req.user.id, content.trim()]
    );

    res.status(201).json({
      comment: {
        ...result.rows[0],
        user_id: req.user.id,
        username: req.user.username,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while adding comment.' });
  }
});

// DELETE /api/comments/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT user_id FROM comments WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    if (result.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own comments.' });
    }
    await pool.query('DELETE FROM comments WHERE id = $1', [req.params.id]);
    res.json({ message: 'Comment deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while deleting comment.' });
  }
});

module.exports = router;
