import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api from './api/axiosClient';

function AuthPage({ mode, onAuth }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post(
        mode === 'login' ? '/auth/login' : '/auth/register',
        mode === 'login' ? { email, password } : { name, email, password }
      );
      localStorage.setItem('ecom_ai_token', res.data.token);
      onAuth(res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'შეცდომა');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h1 className="text-2xl font-bold">{mode === 'login' ? 'შესვლა მაღაზიაში' : 'რეგისტრაცია'}</h1>
        {mode === 'register' && (
          <input type="text" placeholder="სახელი" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        )}
        <input type="email" placeholder="ელფოსტა" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        <input type="password" placeholder="პაროლი" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-medium text-sm cursor-pointer">
          {mode === 'login' ? 'შესვლა' : 'შექმნა'}
        </button>
        <p className="text-xs text-slate-400 text-center">
          {mode === 'login' ? (
            <Link to="/register" className="text-indigo-400 hover:underline">არ გაქვს ანგარიში? რეგისტრაცია</Link>
          ) : (
            <Link to="/login" className="text-indigo-400 hover:underline">უკვე გაქვს ანგარიში? შესვლა</Link>
          )}
        </p>
      </form>
    </div>
  );
}

function OrdersPage({ user }) {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    api.get('/orders').then((res) => setOrders(res.data)).catch(() => {});
  }, []);

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">ჩემი შეკვეთები</h1>
        <Link to="/" className="text-sm text-indigo-400 hover:underline">← მაღაზიაში დაბრუნება</Link>
      </div>
      {orders.length === 0 && <p className="text-slate-400 text-sm">ჯერ შეკვეთები არ გაქვთ.</p>}
      {orders.map((o) => (
        <div key={o._id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm font-semibold">
            <span>შეკვეთა #{o._id.slice(-6)}</span>
            <span className="text-emerald-400">{o.totalGel} ₾</span>
          </div>
          <ul className="text-xs text-slate-400 space-y-1">
            {o.items.map((item, i) => (
              <li key={i}>{item.name} × {item.quantity} — {item.priceGel * item.quantity} ₾</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [aiQuery, setAiQuery] = useState('მინდა ლეპტოპი პროგრამირებისთვის 3000 ლარამდე');
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    api.get('/products').then((res) => setProducts(res.data)).catch(() => {});
    const token = localStorage.getItem('ecom_ai_token');
    if (token) {
      api.get('/auth/me').then((res) => setUser(res.data)).catch(() => localStorage.removeItem('ecom_ai_token'));
    }
  }, []);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i._id === product._id);
      if (existing) return prev.map((i) => (i._id === product._id ? { ...i, quantity: i.quantity + 1 } : i));
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const checkout = async () => {
    if (!user) return navigate('/login');
    const items = cart.map((i) => ({ productId: i._id, quantity: i.quantity }));
    await api.post('/orders', { items });
    setCart([]);
    setStatusMsg('შეკვეთა წარმატებით გაფორმდა!');
  };

  const askAssistant = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    setAiLoading(true);
    setStatusMsg('');
    try {
      const res = await api.post('/ai/recommend', { query: aiQuery });
      setAiResult(res.data);
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'AI შეცდომა');
    } finally {
      setAiLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('ecom_ai_token');
    setUser(null);
  };

  const cartTotal = cart.reduce((sum, i) => sum + i.priceGel * i.quantity, 0);
  const recommendedProducts = products.filter((p) => aiResult?.recommendedProductIds?.includes(p._id));

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" onAuth={(u) => { setUser(u); navigate('/'); }} />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <AuthPage mode="register" onAuth={(u) => { setUser(u); navigate('/'); }} />} />
      <Route path="/orders" element={<OrdersPage user={user} />} />
      <Route
        path="/"
        element={
          <div className="min-h-screen p-6 max-w-6xl mx-auto space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div>
                <span className="text-xs font-semibold text-indigo-400 uppercase">პროექტი 1 • E-Commerce + Gemini AI</span>
                <h1 className="text-2xl font-bold">GeorgianTech Shop AI</h1>
              </div>
              <div className="flex items-center gap-3 text-sm">
                {user ? (
                  <>
                    <span className="text-slate-300">{user.name}</span>
                    <Link to="/orders" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700">შეკვეთები</Link>
                    <button onClick={logout} className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 cursor-pointer">გამოსვლა</button>
                  </>
                ) : (
                  <Link to="/login" className="px-4 py-2 rounded-xl bg-indigo-600 font-medium">შესვლა / რეგისტრაცია</Link>
                )}
              </div>
            </header>

            {statusMsg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">{statusMsg}</div>}

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
                {products.map((p) => (
                  <div key={p._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="text-xs text-indigo-400">{p.category}</span>
                      <h2 className="text-lg font-bold">{p.name}</h2>
                      <p className="text-xs text-slate-400 mt-1">{p.specs}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-lg font-bold text-emerald-400">{p.priceGel} ₾</span>
                      <button onClick={() => addToCart(p)} className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-medium cursor-pointer">
                        კალათაში +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <form onSubmit={askAssistant} className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-5 space-y-3">
                  <h2 className="font-bold text-indigo-300">🤖 AI შოპინგ-ასისტენტი</h2>
                  <p className="text-xs text-slate-400">კითხეთ ბაზაში არსებულ ტექნიკაზე (საჭიროებს ავტორიზაციას).</p>
                  <textarea
                    rows={3}
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-xs"
                  />
                  <button type="submit" disabled={aiLoading} className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-medium cursor-pointer">
                    {aiLoading ? 'AI ეძებს კატალოგში...' : 'რჩევის მიღება'}
                  </button>
                  {aiResult && (
                    <div className="space-y-2 pt-2">
                      <p className="text-xs text-slate-200 bg-slate-950 p-3 rounded-xl">{aiResult.reply}</p>
                      {recommendedProducts.map((rp) => (
                        <div key={rp._id} className="flex items-center justify-between bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-2.5 text-xs">
                          <span>{rp.name} ({rp.priceGel} ₾)</span>
                          <button type="button" onClick={() => addToCart(rp)} className="px-2 py-1 rounded bg-emerald-600 text-white cursor-pointer">
                            დამატება
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </form>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h2 className="font-bold">🛒 კალათა ({cart.length})</h2>
                  {cart.map((item) => (
                    <div key={item._id} className="flex justify-between text-xs text-slate-300">
                      <span>{item.name} × {item.quantity}</span>
                      <span>{item.priceGel * item.quantity} ₾</span>
                    </div>
                  ))}
                  <div className="border-t border-slate-800 pt-2 flex justify-between font-bold text-sm">
                    <span>სულ:</span>
                    <span className="text-emerald-400">{cartTotal} ₾</span>
                  </div>
                  {cart.length > 0 && (
                    <button onClick={checkout} className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-medium cursor-pointer">
                      შეკვეთის გაფორმება
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        }
      />
    </Routes>
  );
}
