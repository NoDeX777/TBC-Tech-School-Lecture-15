import { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('stream_chat_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('stream_chat_token');
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        return api.get('/chat/history');
      })
      .then((res) => setMessages(res.data))
      .catch(() => localStorage.removeItem('stream_chat_token'));
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const res = await api.post(endpoint, mode === 'login' ? { email, password } : { name, email, password });
      localStorage.setItem('stream_chat_token', res.data.token);
      setUser(res.data.user);
      const hist = await api.get('/chat/history');
      setMessages(hist.data);
    } catch (err) {
      setError(err.response?.data?.message || 'ავტორიზაცია ვერ მოხერხდა');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || streaming) return;

    const userText = input.trim();
    setInput('');
    setError('');
    setStreaming(true);

    setMessages((prev) => [...prev, { role: 'user', text: userText }, { role: 'model', text: '' }]);

    try {
      const token = localStorage.getItem('stream_chat_token');
      const response = await fetch(`${API_URL}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: userText }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'სტრიმინგის შეცდომა');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = JSON.parse(line.slice(6));
          if (payload.error) throw new Error(payload.error);
          if (payload.chunk) {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              updated[updated.length - 1] = { ...last, text: last.text + payload.chunk };
              return updated;
            });
          }
        }
      }
    } catch (err) {
      setError(err.message);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setStreaming(false);
    }
  };

  const clearHistory = async () => {
    await api.delete('/chat/history');
    setMessages([]);
  };

  const logout = () => {
    localStorage.removeItem('stream_chat_token');
    setUser(null);
    setMessages([]);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <form onSubmit={handleAuth} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <span className="inline-block text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300">
            თემა 2.2 • Streaming Chat + MongoDB
          </span>
          <h1 className="text-2xl font-bold">{mode === 'login' ? 'შესვლა AI ჩატში' : 'რეგისტრაცია'}</h1>
          {mode === 'register' && (
            <input
              type="text"
              placeholder="სახელი"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
          )}
          <input
            type="email"
            placeholder="ელფოსტა"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="პაროლი (მინ. 6)"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
          />
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-medium text-sm cursor-pointer">
            {mode === 'login' ? 'შესვლა' : 'შექმნა'}
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="w-full text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            {mode === 'login' ? 'ახალი მომხმარებელი ხარ? რეგისტრაცია' : 'უკვე გაქვს ანგარიში? შესვლა'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col max-w-3xl mx-auto p-4 md:p-6">
      <header className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-4">
        <div>
          <h1 className="font-bold">Gemini Streaming მენტორი</h1>
          <p className="text-xs text-slate-400">მომხმარებელი: {user.name} (ისტორია ინახება MongoDB Atlas-ში)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={clearHistory} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs cursor-pointer">
            გასუფთავება
          </button>
          <button onClick={logout} className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 text-xs cursor-pointer">
            გამოსვლა
          </button>
        </div>
      </header>

      <div className="flex-1 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-3 overflow-y-auto mb-4 min-h-[380px]">
        {messages.length === 0 && (
          <p className="text-sm text-slate-500 text-center mt-12">დაიწყეთ დიალოგი — Gemini პასუხს რეალურ დროში დაბეჭდავს...</p>
        )}
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-xl text-sm whitespace-pre-wrap max-w-[85%] ${
              m.role === 'user' ? 'ml-auto bg-sky-600 text-white' : 'bg-slate-800 text-slate-100'
            }`}
          >
            {m.text || (streaming && idx === messages.length - 1 ? '...' : '')}
          </div>
        ))}
      </div>

      {error && <div className="mb-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="დაწერეთ შეტყობინება..."
          className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          disabled={streaming}
          className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 font-medium text-sm cursor-pointer"
        >
          {streaming ? 'იწერება...' : 'გაგზავნა'}
        </button>
      </form>
    </div>
  );
}
