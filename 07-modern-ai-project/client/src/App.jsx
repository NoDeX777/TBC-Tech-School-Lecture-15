import { useEffect, useState } from 'react';
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('skillforge_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [roleTrack, setRoleTrack] = useState('Full-Stack MERN');
  const [level, setLevel] = useState('Junior');
  const [question, setQuestion] = useState('');
  const [userAnswer, setUserAnswer] = useState('');
  const [latestEval, setLatestEval] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('skillforge_token');
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        return api.get('/interview/history');
      })
      .then((res) => setHistory(res.data))
      .catch(() => localStorage.removeItem('skillforge_token'));
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const res = await api.post(endpoint, mode === 'login' ? { email, password } : { name, email, password });
      localStorage.setItem('skillforge_token', res.data.token);
      setUser(res.data.user);
      const hist = await api.get('/interview/history');
      setHistory(hist.data);
    } catch (err) {
      setAuthError(err.response?.data?.message || 'ავტორიზაცია ვერ მოხერხდა');
    }
  };

  const generateQuestion = async () => {
    setLoading(true);
    setError('');
    setLatestEval(null);
    setUserAnswer('');
    try {
      const res = await api.post('/interview/question', { roleTrack, level });
      setQuestion(res.data.question);
    } catch (err) {
      setError(err.response?.data?.message || 'შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  const evaluateAnswer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/interview/evaluate', { roleTrack, level, question, userAnswer });
      setLatestEval(res.data);
      setHistory((prev) => [res.data, ...prev]);
    } catch (err) {
      setError(err.response?.data?.message || 'შეფასების შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('skillforge_token');
    setUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <form onSubmit={handleAuth} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <span className="inline-block text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300">
            პროექტი 3 • SkillForge AI
          </span>
          <h1 className="text-2xl font-bold">{mode === 'login' ? 'შესვლა AI ინტერვიუს სტუდიაში' : 'რეგისტრაცია'}</h1>
          {mode === 'register' && (
            <input type="text" placeholder="სახელი" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
          )}
          <input type="email" placeholder="ელფოსტა" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
          <input type="password" placeholder="პაროლი" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
          {authError && <p className="text-sm text-rose-400">{authError}</p>}
          <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-medium text-sm cursor-pointer">
            {mode === 'login' ? 'შესვლა' : 'შექმნა'}
          </button>
          <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="w-full text-xs text-slate-400 cursor-pointer">
            {mode === 'login' ? 'ახალი ანგარიშის შექმნა' : 'უკვე მაქვს ანგარიში'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div>
          <span className="text-xs font-semibold text-violet-400 uppercase">SkillForge AI • Modern Interview Copilot</span>
          <h1 className="text-2xl font-bold">გამარჯობა, {user.name}</h1>
        </div>
        <button onClick={logout} className="px-4 py-2 rounded-xl bg-slate-800 text-sm cursor-pointer">გამოსვლა</button>
      </header>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <select value={roleTrack} onChange={(e) => setRoleTrack(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm">
            <option value="Full-Stack MERN">Full-Stack MERN</option>
            <option value="Frontend React Developer">Frontend React Developer</option>
            <option value="Node.js Backend Engineer">Node.js Backend Engineer</option>
          </select>
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm">
            <option value="Junior">Junior</option>
            <option value="Middle">Middle</option>
          </select>
          <button onClick={generateQuestion} disabled={loading} className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-medium cursor-pointer">
            {loading ? 'მზადდება...' : '🎯 ახალი ინტერვიუს კითხვა'}
          </button>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}

        {question && (
          <form onSubmit={evaluateAnswer} className="space-y-4 pt-2">
            <div className="p-4 rounded-xl bg-violet-950/30 border border-violet-500/30 text-sm font-medium">
              {question}
            </div>
            <textarea
              rows={4}
              required
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="ჩაწერეთ თქვენი ტექნიკური პასუხი..."
              className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm"
            />
            <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-medium cursor-pointer">
              {loading ? 'AI აფასებს...' : 'პასუხის შეფასება'}
            </button>
          </form>
        )}

        {latestEval && (
          <div className="p-5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-emerald-400">ქულა: {latestEval.score}/100</span>
              <span className="text-xs px-3 py-1 rounded-full bg-violet-500/20 text-violet-300">{latestEval.verdict}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-900 p-3 rounded-xl">
                <div className="font-semibold text-emerald-300 mb-1">ძლიერი მხარეები:</div>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  {latestEval.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl">
                <div className="font-semibold text-amber-300 mb-1">გასაუმჯობესებელი:</div>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  {latestEval.improvements.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            </div>
            <div className="text-xs text-slate-300 bg-slate-900 p-3 rounded-xl">
              <span className="font-semibold text-sky-300">იდეალური პასუხი: </span>
              {latestEval.idealAnswer}
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="font-bold">📊 ინტერვიუების ისტორია (MongoDB Atlas)</h2>
        {history.length === 0 && <p className="text-xs text-slate-500">ისტორია ჯერ ცარიელია.</p>}
        <div className="space-y-2">
          {history.map((h) => (
            <div key={h._id} className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs">
              <div className="truncate pr-4">
                <span className="text-violet-400 font-semibold">[{h.roleTrack} • {h.level}]</span> {h.question}
              </div>
              <span className="font-bold text-emerald-400 shrink-0">{h.score}/100</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
