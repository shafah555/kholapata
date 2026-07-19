import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import CommentSection from './CommentSection';

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  const intervals = [
    ['y', 31536000],
    ['mo', 2592000],
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
  ];
  for (const [label, secs] of intervals) {
    const count = Math.floor(seconds / secs);
    if (count >= 1) return `${count}${label} ago`;
  }
  return 'just now';
}

export default function PostCard({ post, onDeleted }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likesCount, setLikesCount] = useState(Number(post.likes_count) || 0);
  const [showComments, setShowComments] = useState(false);
  const [commentsCount, setCommentsCount] = useState(Number(post.comments_count) || 0);
  const [busy, setBusy] = useState(false);

  async function toggleLike() {
    if (!user) return;
    setBusy(true);
    try {
      if (liked) {
        await api.delete(`/posts/${post.id}/like`);
        setLiked(false);
        setLikesCount((c) => Math.max(c - 1, 0));
      } else {
        await api.post(`/posts/${post.id}/like`);
        setLiked(true);
        setLikesCount((c) => c + 1);
      }
    } catch (err) {
      // ignore
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this post?')) return;
    try {
      await api.delete(`/posts/${post.id}`);
      onDeleted && onDeleted(post.id);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not delete post.');
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
      <div className="flex items-center justify-between">
        <Link to={`/profile/${post.username}`} className="flex items-center gap-2">
          <img
            src={post.avatar_url || `https://ui-avatars.com/api/?name=${post.username}`}
            alt=""
            className="w-9 h-9 rounded-full object-cover"
          />
          <div>
            <p className="font-semibold text-sm text-gray-800">{post.full_name || post.username}</p>
            <p className="text-xs text-gray-400">@{post.username} · {timeAgo(post.created_at)}</p>
          </div>
        </Link>
        {user && user.id === post.user_id && (
          <button onClick={handleDelete} className="text-xs text-red-500 hover:underline">
            Delete
          </button>
        )}
      </div>

      <p className="mt-3 text-gray-800 whitespace-pre-wrap">{post.content}</p>

      {post.image_url && (
        <img src={post.image_url} alt="" className="mt-3 rounded-lg max-h-96 w-full object-cover" />
      )}

      <div className="flex items-center gap-6 mt-3 text-sm text-gray-500">
        <button
          onClick={toggleLike}
          disabled={busy || !user}
          className={`flex items-center gap-1 ${liked ? 'text-red-500 font-semibold' : ''}`}
        >
          {liked ? '❤️' : '🤍'} {likesCount}
        </button>
        <button onClick={() => setShowComments((s) => !s)} className="flex items-center gap-1">
          💬 {commentsCount}
        </button>
      </div>

      {showComments && (
        <CommentSection
          postId={post.id}
          onCommentCountChange={setCommentsCount}
        />
      )}
    </div>
  );
}
