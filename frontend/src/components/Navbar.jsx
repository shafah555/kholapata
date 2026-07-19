import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  async function handleSearch(e) {
    const value = e.target.value;
    setQuery(value);
    if (value.trim().length < 1) {
      setResults([]);
      setShowResults(false);
      return;
    }
    try {
      const res = await api.get(`/users/search?q=${encodeURIComponent(value)}`);
      setResults(res.data.users);
      setShowResults(true);
    } catch (err) {
      // ignore search errors silently
    }
  }

  function goToProfile(username) {
    setQuery('');
    setShowResults(false);
    navigate(`/profile/${username}`);
  }

  return (
    <nav className="bg-kholapata text-white sticky top-0 z-20 shadow-md">
      <div className="max-w-4xl mx-auto flex items-center justify-between px-4 py-3 gap-4">
        <Link to="/" className="text-xl font-bold whitespace-nowrap">
          Kholapata
        </Link>

        <div className="relative flex-1 max-w-xs">
          <input
            value={query}
            onChange={handleSearch}
            onFocus={() => query && setShowResults(true)}
            onBlur={() => setTimeout(() => setShowResults(false), 150)}
            placeholder="Search people..."
            className="w-full rounded-full px-4 py-1.5 text-sm text-gray-800 focus:outline-none"
          />
          {showResults && results.length > 0 && (
            <div className="absolute mt-1 w-full bg-white rounded-lg shadow-lg text-gray-800 overflow-hidden">
              {results.map((u) => (
                <button
                  key={u.id}
                  onMouseDown={() => goToProfile(u.username)}
                  className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm flex items-center gap-2"
                >
                  <img
                    src={u.avatar_url || `https://ui-avatars.com/api/?name=${u.username}`}
                    alt=""
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  <span>@{u.username}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm whitespace-nowrap">
          {user ? (
            <>
              <Link to="/" className="hover:underline">Feed</Link>
              <Link to={`/profile/${user.username}`} className="hover:underline">
                Profile
              </Link>
              <button onClick={logout} className="bg-white text-kholapata px-3 py-1 rounded-full font-medium">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">Login</Link>
              <Link to="/register" className="bg-white text-kholapata px-3 py-1 rounded-full font-medium">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
