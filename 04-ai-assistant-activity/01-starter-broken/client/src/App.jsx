import { useEffect, useState } from 'react';
import axiosClient from './api/axiosClient';
import ChefStudioPage from './pages/ChefStudioPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('smartchef_token');
    if (!token) return;
    axiosClient.get('/auth/me').then((res) => setUser(res.data)).catch(() => localStorage.removeItem('smartchef_token'));
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const res = await axiosClient.post(endpoint, mode === 'login' ? { email, password } : { name, email, password });
      localStorage.setItem('smartchef_token', res.data.token);
      setUser(res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'შეცდომა');
    }
  };

  if (user) {
    return (
      <ChefStudioPage
        user={user}
        onLogout={() => {
          localStorage.removeItem('smartchef_token');
          setUser(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={handleAuth} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h1 className="text-2xl font-bold">{mode === 'login' ? 'SmartChef შესვლა' : 'SmartChef რეგისტრაცია'}</h1>
        {mode === 'register' && (
          <input type="text" placeholder="სახელი" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        )}
        <input type="email" placeholder="ელფოსტა" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        <input type="password" placeholder="პაროლი" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 font-medium text-sm cursor-pointer">
          {mode === 'login' ? 'შესვლა' : 'რეგისტრაცია'}
        </button>
        <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="w-full text-xs text-slate-400 cursor-pointer">
          {mode === 'login' ? 'რეგისტრაცია' : 'შესვლა'}
        </button>
      </form>
    </div>
  );
}
