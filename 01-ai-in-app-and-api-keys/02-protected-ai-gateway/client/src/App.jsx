import { useEffect, useState } from 'react';
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ai_gateway_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('ai_gateway_token');
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem('ai_gateway_token'));
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, email, password };
      const res = await api.post(endpoint, payload);
      localStorage.setItem('ai_gateway_token', res.data.token);
      setUser(res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'ავტორიზაციის შეცდომა');
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/ask', { prompt });
      setAnswer(res.data.answer);
      setUser((prev) => ({
        ...prev,
        aiRequestsUsed: res.data.aiRequestsUsed,
        quota: res.data.quota,
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'შეცდომა მოთხოვნისას');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('ai_gateway_token');
    setUser(null);
    setAnswer('');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <form onSubmit={handleAuth} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <span className="inline-block text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
            თემა 1.2 • Protected AI Gateway
          </span>
          <h1 className="text-2xl font-bold">
            {mode === 'login' ? 'შესვლა AI სისტემაში' : 'ანგარიშის შექმნა'}
          </h1>

          {mode === 'register' && (
            <div>
              <label htmlFor="gw-name" className="block text-sm text-slate-300 mb-1">სახელი</label>
              <input
                id="gw-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="gw-email" className="block text-sm text-slate-300 mb-1">ელფოსტა</label>
            <input
              id="gw-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="gw-password" className="block text-sm text-slate-300 mb-1">პაროლი</label>
            <input
              id="gw-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-sm text-rose-400">{error}</p>}

          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-medium text-sm cursor-pointer">
            {mode === 'login' ? 'შესვლა' : 'რეგისტრაცია'}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            className="w-full text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            {mode === 'login' ? 'არ გაქვთ ანგარიში? დარეგისტრირდით' : 'უკვე გაქვთ ანგარიში? შედით'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div>
          <h1 className="text-xl font-bold">გამარჯობა, {user.name}</h1>
          <p className="text-xs text-slate-400">
            გამოყენებული AI კვოტა: <span className="text-emerald-400 font-semibold">{user.aiRequestsUsed} / {user.quota}</span>
          </p>
        </div>
        <button onClick={logout} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm cursor-pointer">
          გამოსვლა
        </button>
      </header>

      <form onSubmit={handleAsk} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <label htmlFor="gw-prompt" className="block text-sm font-medium text-slate-300">
          დაცული AI Gateway (/api/ai/ask + JWT Bearer Token)
        </label>
        <textarea
          id="gw-prompt"
          rows={3}
          required
          placeholder="დაუსვით კითხვა Gemini-ს..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-medium text-sm cursor-pointer"
        >
          {loading ? 'მუშავდება...' : 'გაგზავნა'}
        </button>

        {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
        {answer && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm whitespace-pre-wrap leading-relaxed">
            {answer}
          </div>
        )}
      </form>
    </div>
  );
}
