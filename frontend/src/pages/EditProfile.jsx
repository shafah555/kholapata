import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function EditProfile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    bio: user?.bio || '',
    avatar_url: user?.avatar_url || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/users/me', form);
      setUser(res.data.user);
      localStorage.setItem('kholapata_user', JSON.stringify(res.data.user));
      navigate(`/profile/${res.data.user.username}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-12 bg-white p-6 rounded-xl shadow-sm">
      <h1 className="text-xl font-bold mb-4 text-gray-800">Edit Profile</h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs text-gray-500">Full name</label>
          <input
            value={form.full_name}
            onChange={(e) => update('full_name', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500">Bio</label>
          <textarea
            value={form.bio}
            onChange={(e) => update('bio', e.target.value)}
            rows={3}
            maxLength={300}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata resize-none"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500">Avatar image URL</label>
          <input
            value={form.avatar_url}
            onChange={(e) => update('avatar_url', e.target.value)}
            placeholder="https://..."
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
          />
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-kholapata text-white rounded-lg py-2 font-semibold hover:bg-kholapata-dark transition"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
