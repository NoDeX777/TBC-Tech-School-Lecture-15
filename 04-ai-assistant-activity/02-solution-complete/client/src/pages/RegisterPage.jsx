import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (user) return <Navigate to="/chef" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(name, email, password);
    } catch (err) {
      setError(err.response?.data?.message || 'რეგისტრაცია ვერ მოხერხდა');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <span className="inline-block text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
          SmartChef AI • Register
        </span>
        <h1 className="text-2xl font-bold">ანგარიშის შექმნა</h1>
        <div>
          <label htmlFor="scr-name" className="block text-sm text-slate-300 mb-1">სახელი</label>
          <input id="scr-name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="scr-email" className="block text-sm text-slate-300 mb-1">ელფოსტა</label>
          <input id="scr-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="scr-pass" className="block text-sm text-slate-300 mb-1">პაროლი (მინ. 6 სიმბოლო)</label>
          <input id="scr-pass" type="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-medium text-sm cursor-pointer">
          რეგისტრაცია
        </button>
        <p className="text-xs text-slate-400 text-center">
          უკვე გაქვთ ანგარიში? <Link to="/login" className="text-emerald-400 hover:underline">შესვლა</Link>
        </p>
      </form>
    </div>
  );
}
