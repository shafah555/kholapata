import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';

export default function Profile() {
  const { username } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);
  const [listModal, setListModal] = useState(null); // 'followers' | 'following' | null
  const [listData, setListData] = useState([]);

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  async function loadProfile() {
    setLoading(true);
    try {
      const res = await api.get(`/users/${username}`);
      setProfile(res.data.user);
      const postsRes = await api.get(`/posts/user/${res.data.user.id}`);
      setPosts(postsRes.data.posts);
    } catch (err) {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  async function toggleFollow() {
    if (!currentUser || !profile) return;
    setFollowBusy(true);
    try {
      if (profile.is_following) {
        await api.delete(`/users/${profile.id}/follow`);
        setProfile((p) => ({ ...p, is_following: false, followers_count: p.followers_count - 1 }));
      } else {
        await api.post(`/users/${profile.id}/follow`);
        setProfile((p) => ({ ...p, is_following: true, followers_count: p.followers_count + 1 }));
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Action failed.');
    } finally {
      setFollowBusy(false);
    }
  }

  async function openList(type) {
    setListModal(type);
    try {
      const res = await api.get(`/users/${profile.id}/${type}`);
      setListData(res.data[type]);
    } catch (err) {
      setListData([]);
    }
  }

  function handleDeleted(id) {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  if (loading) return <p className="text-center text-gray-400 py-10">Loading profile...</p>;
  if (!profile) return <p className="text-center text-gray-400 py-10">User not found.</p>;

  return (
    <div className="max-w-xl mx-auto py-6 px-4">
      <div className="bg-white rounded-xl shadow-sm p-6 mb-4">
        <div className="flex items-center gap-4">
          <img
            src={profile.avatar_url || `https://ui-avatars.com/api/?name=${profile.username}&size=128`}
            alt=""
            className="w-20 h-20 rounded-full object-cover"
          />
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-800">{profile.full_name || profile.username}</h2>
            <p className="text-gray-400 text-sm">@{profile.username}</p>
          </div>
          {profile.is_self ? (
            <Link
              to="/settings"
              className="border border-kholapata text-kholapata px-4 py-1.5 rounded-full text-sm font-semibold"
            >
              Edit Profile
            </Link>
          ) : currentUser ? (
            <button
              onClick={toggleFollow}
              disabled={followBusy}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
                profile.is_following
                  ? 'border border-kholapata text-kholapata'
                  : 'bg-kholapata text-white'
              }`}
            >
              {profile.is_following ? 'Unfollow' : 'Follow'}
            </button>
          ) : null}
        </div>

        {profile.bio && <p className="mt-4 text-gray-700 text-sm">{profile.bio}</p>}

        <div className="flex gap-6 mt-4 text-sm">
          <span>
            <strong>{profile.posts_count}</strong> <span className="text-gray-400">Posts</span>
          </span>
          <button onClick={() => openList('followers')} className="hover:underline">
            <strong>{profile.followers_count}</strong> <span className="text-gray-400">Followers</span>
          </button>
          <button onClick={() => openList('following')} className="hover:underline">
            <strong>{profile.following_count}</strong> <span className="text-gray-400">Following</span>
          </button>
        </div>
      </div>

      {posts.length === 0 ? (
        <p className="text-center text-gray-400 py-10">No posts yet.</p>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} onDeleted={handleDeleted} />)
      )}

      {listModal && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-30"
          onClick={() => setListModal(null)}
        >
          <div
            className="bg-white rounded-xl p-4 w-80 max-h-96 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold mb-3 capitalize">{listModal}</h3>
            {listData.length === 0 ? (
              <p className="text-gray-400 text-sm">Nobody here yet.</p>
            ) : (
              listData.map((u) => (
                <Link
                  key={u.id}
                  to={`/profile/${u.username}`}
                  onClick={() => setListModal(null)}
                  className="flex items-center gap-2 py-2 hover:bg-gray-50 rounded-lg px-1"
                >
                  <img
                    src={u.avatar_url || `https://ui-avatars.com/api/?name=${u.username}`}
                    alt=""
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span className="text-sm">@{u.username}</span>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
