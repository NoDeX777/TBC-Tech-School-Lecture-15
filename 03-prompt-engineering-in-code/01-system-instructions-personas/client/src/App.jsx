import { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [personas, setPersonas] = useState([]);
  const [personaId, setPersonaId] = useState('mentor');
  const [prompt, setPrompt] = useState('რა არის JWT ტოკენი და რატომ ვიყენებთ მას?');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}/personas`).then((res) => setPersonas(res.data)).catch(() => {});
  }, []);

  const selectedPersona = personas.find((p) => p.id === personaId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/ask`, { prompt, personaId });
      setAnswer(res.data.answer);
    } catch (err) {
      setError(err.response?.data?.message || 'შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-6">
      <header className="space-y-1">
        <span className="inline-block text-xs font-semibold uppercase px-3 py-1 rounded-full bg-amber-500/20 text-amber-300">
          თემა 3.1 • System Instructions
        </span>
        <h1 className="text-3xl font-bold">როგორ ცვლის System Instruction AI-ის ქცევას</h1>
      </header>

      <div className="grid sm:grid-cols-2 gap-3">
        {personas.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPersonaId(p.id)}
            className={`text-left p-4 rounded-xl border transition cursor-pointer ${
              personaId === p.id
                ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                : 'bg-slate-900 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="font-semibold text-sm">{p.label}</div>
            <div className="text-xs text-slate-400 mt-1 line-clamp-2">{p.instruction}</div>
          </button>
        ))}
      </div>

      {selectedPersona && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
          <span className="text-amber-400 font-semibold">აქტიური systemInstruction: </span>
          {selectedPersona.instruction}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 font-medium text-sm text-slate-950 cursor-pointer"
        >
          {loading ? 'გენერაცია...' : 'შეკითხვის გაგზავნა'}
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
