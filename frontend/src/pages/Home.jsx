import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';

export default function Home() {
  const { user } = useAuth();
  const [tab, setTab] = useState('all'); // 'all' | 'following'
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function loadFeed() {
    setLoading(true);
    try {
      const endpoint = tab === 'following' ? '/posts/following' : '/posts';
      const res = await api.get(endpoint);
      setPosts(res.data.posts);
    } catch (err) {
      // if following requires auth and fails, fall back silently
    } finally {
      setLoading(false);
    }
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    setError('');
    try {
      const res = await api.post('/posts', { content, image_url: imageUrl });
      setPosts((prev) => [res.data.post, ...prev]);
      setContent('');
      setImageUrl('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create post.');
    } finally {
      setPosting(false);
    }
  }

  function handleDeleted(id) {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="max-w-xl mx-auto py-6 px-4">
      {user && (
        <form onSubmit={handleCreatePost} className="bg-white rounded-xl shadow-sm p-4 mb-4">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`What's on your mind, ${user.full_name || user.username}?`}
            rows={3}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata resize-none"
          />
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Image URL (optional)"
            className="w-full border rounded-lg px-3 py-2 text-sm mt-2 focus:outline-none focus:ring-1 focus:ring-kholapata"
          />
          {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
          <div className="flex justify-end mt-2">
            <button
              type="submit"
              disabled={posting || !content.trim()}
              className="bg-kholapata text-white px-4 py-1.5 rounded-full text-sm font-semibold disabled:bg-gray-300"
            >
              {posting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-4 mb-4 border-b">
        <button
          onClick={() => setTab('all')}
          className={`pb-2 text-sm font-semibold ${
            tab === 'all' ? 'text-kholapata border-b-2 border-kholapata' : 'text-gray-400'
          }`}
        >
          All Posts
        </button>
        {user && (
          <button
            onClick={() => setTab('following')}
            className={`pb-2 text-sm font-semibold ${
              tab === 'following' ? 'text-kholapata border-b-2 border-kholapata' : 'text-gray-400'
            }`}
          >
            Following
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-center text-gray-400 py-10">Loading posts...</p>
      ) : posts.length === 0 ? (
        <p className="text-center text-gray-400 py-10">
          {tab === 'following'
            ? "No posts yet. Follow people to see their posts here."
            : 'No posts yet. Be the first to share something!'}
        </p>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} onDeleted={handleDeleted} />)
      )}
    </div>
  );
}
