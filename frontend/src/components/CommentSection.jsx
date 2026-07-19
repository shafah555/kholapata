import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function CommentSection({ postId, onCommentCountChange }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    api
      .get(`/comments/post/${postId}`)
      .then((res) => setComments(res.data.comments))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [postId]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!text.trim() || !user) return;
    setPosting(true);
    try {
      const res = await api.post(`/comments/post/${postId}`, { content: text.trim() });
      const newComment = { ...res.data.comment, avatar_url: user.avatar_url, full_name: user.full_name };
      setComments((prev) => {
        const updated = [...prev, newComment];
        onCommentCountChange && onCommentCountChange(updated.length);
        return updated;
      });
      setText('');
    } catch (err) {
      alert(err.response?.data?.error || 'Could not add comment.');
    } finally {
      setPosting(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/comments/${id}`);
      setComments((prev) => {
        const updated = prev.filter((c) => c.id !== id);
        onCommentCountChange && onCommentCountChange(updated.length);
        return updated;
      });
    } catch (err) {
      alert(err.response?.data?.error || 'Could not delete comment.');
    }
  }

  return (
    <div className="mt-3 border-t pt-3">
      {loading ? (
        <p className="text-xs text-gray-400">Loading comments...</p>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {comments.length === 0 && (
            <p className="text-xs text-gray-400">No comments yet. Be the first to reply.</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2 text-sm">
              <img
                src={c.avatar_url || `https://ui-avatars.com/api/?name=${c.username}`}
                alt=""
                className="w-6 h-6 rounded-full object-cover mt-0.5"
              />
              <div className="bg-gray-100 rounded-lg px-3 py-1.5 flex-1">
                <p className="font-semibold text-xs text-gray-700">@{c.username}</p>
                <p className="text-gray-800">{c.content}</p>
              </div>
              {user && user.id === c.user_id && (
                <button
                  onClick={() => handleDelete(c.id)}
                  className="text-xs text-red-400 hover:underline mt-1"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {user ? (
        <form onSubmit={handleAdd} className="flex items-center gap-2 mt-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a comment..."
            className="flex-1 border rounded-full px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
          />
          <button
            type="submit"
            disabled={posting || !text.trim()}
            className="text-kholapata font-semibold text-sm disabled:text-gray-300"
          >
            Post
          </button>
        </form>
      ) : (
        <p className="text-xs text-gray-400 mt-2">Log in to comment.</p>
      )}
    </div>
  );
}
