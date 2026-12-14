import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function ChefStudioPage() {
  const { user, logout } = useAuth();
  const [ingredients, setIngredients] = useState('კვერცხი, პომიდორი, სულგუნი, რეჰანი');
  const [diet, setDiet] = useState('სტანდარტული');
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mini Sous-Chef Chat state per selected recipe
  const [activeRecipeId, setActiveRecipeId] = useState(null);
  const [question, setQuestion] = useState('');
  const [chatAnswer, setChatAnswer] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    axiosClient.get('/recipes').then((res) => setRecipes(res.data)).catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.post('/recipes/generate', { ingredients, diet });
      setRecipes((prev) => [res.data, ...prev]);
      setActiveRecipeId(res.data._id);
      setChatAnswer('');
    } catch (err) {
      setError(err.response?.data?.message || 'გენერაცია ვერ მოხერხდა');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    await axiosClient.delete(`/recipes/${id}`);
    setRecipes((prev) => prev.filter((r) => r._id !== id));
    if (activeRecipeId === id) setActiveRecipeId(null);
  };

  const handleAskChef = async (e, recipeId) => {
    e.preventDefault();
    if (!question.trim()) return;
    setChatLoading(true);
    setChatAnswer('');
    try {
      const res = await axiosClient.post(`/recipes/${recipeId}/ask`, { question });
      setChatAnswer(res.data.answer);
      setQuestion('');
    } catch (err) {
      setChatAnswer(err.response?.data?.message || 'შეცდომა');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div>
          <span className="text-xs font-semibold text-emerald-400 uppercase">SmartChef AI • Protected Studio</span>
          <h1 className="text-2xl font-bold">გამარჯობა, შეფ {user?.name}</h1>
        </div>
        <button onClick={logout} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm cursor-pointer">
          გამოსვლა
        </button>
      </header>

      <form onSubmit={handleGenerate} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">რა პროდუქტები გაქვთ მაცივარში?</h2>
        <div className="grid md:grid-cols-4 gap-3">
          <input
            type="text"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder="მაგ: ქათამი, ბრინჯი, ნიორი..."
            className="md:col-span-3 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm"
          />
          <select
            value={diet}
            onChange={(e) => setDiet(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm"
          >
            <option value="სტანდარტული">სტანდარტული</option>
            <option value="ვეგეტარიანული">ვეგეტარიანული</option>
            <option value="დაბალკალორიული">დაბალკალორიული</option>
            <option value="მაღალცილოვანი">მაღალცილოვანი</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-medium text-sm cursor-pointer"
        >
          {loading ? 'AI შეფი ამზადებს რეცეპტს...' : 'რეცეპტის გენერაცია'}
        </button>
        {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
      </form>

      <div className="grid md:grid-cols-2 gap-4">
        {recipes.map((recipe) => (
          <div key={recipe._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-emerald-300">{recipe.title}</h3>
                <button onClick={() => handleDelete(recipe._id)} className="text-xs text-slate-500 hover:text-rose-400 cursor-pointer">
                  წაშლა
                </button>
              </div>
              <div className="flex gap-2 text-xs text-slate-300">
                <span className="px-2 py-0.5 rounded bg-slate-800">{recipe.prepMinutes} წთ</span>
                <span className="px-2 py-0.5 rounded bg-slate-800">{recipe.calories} კკალ</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{recipe.diet}</span>
              </div>
              <div className="text-xs text-slate-300">
                <span className="font-semibold text-slate-200">ინგრედიენტები: </span>
                {recipe.ingredientsUsed.join(', ')}
              </div>
              <ol className="list-decimal list-inside text-xs text-slate-300 space-y-1">
                {recipe.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              {recipe.chefTip && (
                <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
                  💡 შეფის რჩევა: {recipe.chefTip}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActiveRecipeId(activeRecipeId === recipe._id ? null : recipe._id);
                  setChatAnswer('');
                }}
                className="text-xs text-sky-400 hover:underline cursor-pointer"
              >
                {activeRecipeId === recipe._id ? 'დახურე AI Sous-Chef' : '💬 ჰკითხე AI Sous-Chef-ს ამ რეცეპტზე'}
              </button>

              {activeRecipeId === recipe._id && (
                <form onSubmit={(e) => handleAskChef(e, recipe._id)} className="mt-3 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="მაგ: რით შევცვალო ყველი?"
                      className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs"
                    />
                    <button type="submit" disabled={chatLoading} className="px-3 py-1.5 rounded-lg bg-sky-600 text-xs font-medium cursor-pointer">
                      {chatLoading ? '...' : 'კითხვა'}
                    </button>
                  </div>
                  {chatAnswer && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap">
                      {chatAnswer}
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
