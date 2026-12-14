import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function ChefStudioPage({ user, onLogout }) {
  const [ingredients, setIngredients] = useState('კვერცხი, პომიდორი, სულგუნი, რეჰანი');
  const [diet, setDiet] = useState('სტანდარტული');
  const [recipes, setRecipes] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axiosClient.get('/recipes').then((res) => setRecipes(res.data)).catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // TODO 4: გამოიძახეთ axiosClient.post('/recipes/generate', { ingredients, diet })
      // და ჩაამატეთ res.data recipes მასივის დასაწყისში
      const res = await axiosClient.post('/recipes/generate', { ingredients, diet });
      setRecipes((prev) => [res.data, ...prev]);
    } catch (err) {
      setError(err.response?.data?.message || 'გენერაცია ვერ მოხერხდა');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto space-y-6">
      <header className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div>
          <h1 className="text-xl font-bold">SmartChef AI (Starter)</h1>
          <p className="text-xs text-slate-400">მზარეული: {user.name}</p>
        </div>
        <button onClick={onLogout} className="px-4 py-2 rounded-xl bg-slate-800 text-xs cursor-pointer">
          გამოსვლა
        </button>
      </header>

      <form onSubmit={handleGenerate} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <input
          type="text"
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          placeholder="შეიყვანეთ პროდუქტები..."
          className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm"
        />
        <select
          value={diet}
          onChange={(e) => setDiet(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm"
        >
          <option value="სტანდარტული">სტანდარტული</option>
          <option value="ვეგეტარიანული">ვეგეტარიანული</option>
          <option value="დაბალკალორიული">დაბალკალორიული</option>
        </select>
        <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-sm font-medium cursor-pointer">
          {loading ? 'მზადდება...' : 'რეცეპტის გენერაცია'}
        </button>
        {error && <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">{error}</div>}
      </form>

      <div className="space-y-3">
        {recipes.map((r) => (
          <div key={r._id} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h3 className="font-bold">{r.title}</h3>
          </div>
        ))}
      </div>
    </div>
  );
}
