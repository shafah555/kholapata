import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-12 bg-white p-6 rounded-xl shadow-sm">
      <h1 className="text-2xl font-bold text-center text-kholapata mb-1">Kholapata</h1>
      <p className="text-center text-gray-400 text-sm mb-6">Create your account</p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          value={form.full_name}
          onChange={(e) => update('full_name', e.target.value)}
          placeholder="Full name"
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
        />
        <input
          value={form.username}
          onChange={(e) => update('username', e.target.value)}
          placeholder="Username"
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
          required
        />
        <input
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          type="email"
          placeholder="Email"
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
          required
        />
        <input
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          type="password"
          placeholder="Password (min 6 characters)"
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kholapata"
          required
        />
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-kholapata text-white rounded-lg py-2 font-semibold hover:bg-kholapata-dark transition"
        >
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-4">
        Already have an account?{' '}
        <Link to="/login" className="text-kholapata font-semibold">
          Log in
        </Link>
      </p>
    </div>
  );
}
