import { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [status, setStatus] = useState(null);
  const [prompt, setPrompt] = useState('ამიხსენი 2 წინადადებით, რატომ არ უნდა ჩავწეროთ API Key React-ში.');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_URL}/ai/status`)
      .then((res) => setStatus(res.data))
      .catch(() => setStatus({ configured: false, offline: true }));
  }, []);

  const handleAsk = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setAnswer('');
    try {
      const res = await axios.post(`${API_URL}/ai/ask`, { prompt });
      setAnswer(res.data.answer);
    } catch (err) {
      setError(err.response?.data?.message || 'სერვერთან კავშირის შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-6">
      <header className="space-y-2">
        <span className="inline-block text-xs font-semibold uppercase px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300">
          თემა 1.1 • API გასაღების უსაფრთხოება
        </span>
        <h1 className="text-3xl font-bold">Front End vs Backend Proxy არქიტექტურა</h1>
        <p className="text-slate-400 text-sm">
          React-მა არ იცის <code className="text-emerald-400">GEMINI_API_KEY</code> — ის მხოლოდ ჩვენს Express სერვერს უკავშირდება.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl p-4 space-y-2">
          <h2 className="font-semibold text-rose-300">❌ არასწორი გზა (Front End)</h2>
          <pre className="text-xs bg-slate-950/80 p-3 rounded-lg overflow-x-auto text-rose-200">
{`// client/.env (საშიშია!)
VITE_GEMINI_API_KEY=AIzaSy...

// ბრაუზერში DevTools -> Network ტაბში
// ნებისმიერი ადამიანი ნახავს გასაღებს!`}
          </pre>
        </div>

        <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 space-y-2">
          <h2 className="font-semibold text-emerald-300">✅ სწორი გზა (Backend Proxy)</h2>
          <pre className="text-xs bg-slate-950/80 p-3 rounded-lg overflow-x-auto text-emerald-200">
{`// server/.env (დაცულია სერვერზე)
GEMINI_API_KEY=AIzaSy...

// React -> POST /api/ai/ask -> Express -> Gemini`}
          </pre>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <div>
          <span className="text-slate-400">სერვერის სტატუსი: </span>
          {status?.offline ? (
            <span className="text-rose-400 font-medium">სერვერი გათიშულია</span>
          ) : status?.configured ? (
            <span className="text-emerald-400 font-medium">
              გასაღები კონფიგურირებულია ({status.maskedKey}) • მოდელი: {status.model}
            </span>
          ) : (
            <span className="text-amber-400 font-medium">
              დაამატეთ GEMINI_API_KEY server/.env ფაილში
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleAsk} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <label htmlFor="prompt-input" className="block text-sm font-medium text-slate-300">
          გააგზავნე კითხვა Express Proxy-ის გავლით:
        </label>
        <textarea
          id="prompt-input"
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-medium text-sm cursor-pointer"
        >
          {loading ? 'Gemini ფიქრობს...' : 'გაგზავნა /api/ai/ask-ზე'}
        </button>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {answer && (
          <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-2">
            <div className="text-xs text-emerald-400 font-semibold">Gemini-ს პასუხი (Proxy-დან):</div>
            <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{answer}</p>
          </div>
        )}
      </form>
    </div>
  );
}
