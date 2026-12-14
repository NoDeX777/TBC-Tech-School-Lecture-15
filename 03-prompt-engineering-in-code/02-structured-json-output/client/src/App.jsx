import { useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [topic, setTopic] = useState('React Custom Hooks და Context API');
  const [level, setLevel] = useState('Intermediate');
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/study-plan`, { topic, level });
      setPlan(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-6">
      <header className="space-y-1">
        <span className="inline-block text-xs font-semibold uppercase px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300">
          თემა 3.2 • Structured JSON Output
        </span>
        <h1 className="text-3xl font-bold">Gemini JSON Schema → React UI კომპონენტები</h1>
      </header>

      <form onSubmit={handleGenerate} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="რა თემა გინდა ისწავლო?"
          className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm"
        />
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm"
        >
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 font-medium text-sm text-slate-950 cursor-pointer"
        >
          {loading ? 'იქმნება...' : 'JSON გენერაცია'}
        </button>
      </form>

      {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}

      {plan && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-cyan-300">{plan.topicTitle}</h2>
              <div className="flex gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-slate-800">{plan.difficulty}</span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                  ~{plan.estimatedHours} სთ
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {plan.keyConcepts.map((c, i) => (
                <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700">
                  #{c}
                </span>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {plan.steps.map((s) => (
              <div key={s.stepNumber} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1.5">
                <div className="text-xs font-semibold text-cyan-400">ნაბიჯი {s.stepNumber}</div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{s.practiceTask}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
