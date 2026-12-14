import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (user) return <Navigate to="/chef" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.message || 'შესვლა ვერ მოხერხდა');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <span className="inline-block text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
          SmartChef AI • Login
        </span>
        <h1 className="text-2xl font-bold">შესვლა სამზარეულოში</h1>
        <div>
          <label htmlFor="sc-email" className="block text-sm text-slate-300 mb-1">ელფოსტა</label>
          <input id="sc-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="sc-pass" className="block text-sm text-slate-300 mb-1">პაროლი</label>
          <input id="sc-pass" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-medium text-sm cursor-pointer">
          შესვლა
        </button>
        <p className="text-xs text-slate-400 text-center">
          არ გაქვთ ანგარიში? <Link to="/register" className="text-emerald-400 hover:underline">რეგისტრაცია</Link>
        </p>
      </form>
    </div>
  );
}
