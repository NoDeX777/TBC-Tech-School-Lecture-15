import { useEffect, useState } from 'react';
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('school_ai_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [authError, setAuthError] = useState('');

  const [lessons, setLessons] = useState([]);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [attempts, setAttempts] = useState([]);

  // Teacher create lesson
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Full-Stack');
  const [newContent, setNewContent] = useState('');

  // AI Tutor & Quiz
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorAnswer, setTutorAnswer] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState('');
  const [aiError, setAiError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadPortalData = async () => {
    const [lessonsRes, attemptsRes] = await Promise.all([api.get('/lessons'), api.get('/attempts')]);
    setLessons(lessonsRes.data);
    setAttempts(attemptsRes.data);
    if (lessonsRes.data.length > 0) setSelectedLesson(lessonsRes.data[0]);
  };

  useEffect(() => {
    const token = localStorage.getItem('school_ai_token');
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        return loadPortalData();
      })
      .catch(() => localStorage.removeItem('school_ai_token'));
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, email, password, role };
      const res = await api.post(endpoint, payload);
      localStorage.setItem('school_ai_token', res.data.token);
      setUser(res.data.user);
      await loadPortalData();
    } catch (err) {
      setAuthError(err.response?.data?.message || 'ავტორიზაცია ვერ მოხერხდა');
    }
  };

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    const res = await api.post('/lessons', { title: newTitle, subject: newSubject, content: newContent });
    setLessons((prev) => [res.data, ...prev]);
    setSelectedLesson(res.data);
    setNewTitle('');
    setNewContent('');
  };

  const askTutor = async (e) => {
    e.preventDefault();
    if (!selectedLesson || !tutorQuestion.trim()) return;
    setLoading(true);
    setAiError('');
    try {
      const res = await api.post(`/lessons/${selectedLesson._id}/tutor`, { question: tutorQuestion });
      setTutorAnswer(res.data.answer);
    } catch (err) {
      setAiError(err.response?.data?.message || 'შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  const generateQuiz = async () => {
    if (!selectedLesson) return;
    setLoading(true);
    setAiError('');
    setQuiz(null);
    setAnswers({});
    setQuizResult('');
    try {
      const res = await api.post(`/lessons/${selectedLesson._id}/quiz`);
      setQuiz(res.data.questions);
    } catch (err) {
      setAiError(err.response?.data?.message || 'ქვიზის შეცდომა');
    } finally {
      setLoading(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz) return;
    let score = 0;
    quiz.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score += 1;
    });
    const res = await api.post('/attempts', {
      lessonId: selectedLesson._id,
      lessonTitle: selectedLesson.title,
      score,
      total: quiz.length,
    });
    setAttempts((prev) => [res.data, ...prev]);
    setQuizResult(`შედეგი: ${score} / ${quiz.length}`);
  };

  const logout = () => {
    localStorage.removeItem('school_ai_token');
    setUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <form onSubmit={handleAuth} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <span className="inline-block text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300">
            პროექტი 2 • სკოლის ვებსერვისი (EduPulse AI)
          </span>
          <h1 className="text-2xl font-bold">{mode === 'login' ? 'შესვლა სკოლის პორტალზე' : 'მოსწავლის / მასწავლებლის რეგისტრაცია'}</h1>
          {mode === 'register' && (
            <>
              <input type="text" placeholder="სახელი და გვარი" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
              <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm">
                <option value="student">მოსწავლე (Student)</option>
                <option value="teacher">მასწავლებელი (Teacher)</option>
              </select>
            </>
          )}
          <input type="email" placeholder="ელფოსტა" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
          <input type="password" placeholder="პაროლი (მინ. 6)" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
          {authError && <p className="text-sm text-rose-400">{authError}</p>}
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-medium text-sm cursor-pointer">
            {mode === 'login' ? 'შესვლა' : 'რეგისტრაცია'}
          </button>
          <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="w-full text-xs text-slate-400 cursor-pointer">
            {mode === 'login' ? 'ახალი ანგარიშის შექმნა' : 'უკვე მაქვს ანგარიში'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div>
          <span className="text-xs font-semibold text-sky-400 uppercase">EduPulse AI • {user.role === 'teacher' ? 'მასწავლებლის პანელი' : 'მოსწავლის პორტალი'}</span>
          <h1 className="text-2xl font-bold">გამარჯობა, {user.name}</h1>
        </div>
        <button onClick={logout} className="px-4 py-2 rounded-xl bg-slate-800 text-sm cursor-pointer">გამოსვლა</button>
      </header>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
            <h2 className="font-bold text-sm text-slate-300">📚 გაკვეთილები</h2>
            {lessons.map((l) => (
              <button
                key={l._id}
                onClick={() => {
                  setSelectedLesson(l);
                  setTutorAnswer('');
                  setQuiz(null);
                }}
                className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer ${
                  selectedLesson?._id === l._id ? 'bg-sky-500/15 border-sky-400 text-sky-200' : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="font-semibold">{l.title}</div>
                <div className="text-slate-400 mt-0.5">{l.subject}</div>
              </button>
            ))}
          </div>

          {user.role === 'teacher' && (
            <form onSubmit={handleCreateLesson} className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
              <h2 className="font-bold text-sm text-emerald-300">+ ახალი გაკვეთილი (Teacher)</h2>
              <input type="text" placeholder="სათაური" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs" />
              <input type="text" placeholder="საგანი" required value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs" />
              <textarea rows={3} placeholder="გაკვეთილის მასალა..." required value={newContent} onChange={(e) => setNewContent(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs" />
              <button type="submit" className="w-full py-2 rounded-lg bg-emerald-600 text-xs font-medium cursor-pointer">დამატება</button>
            </form>
          )}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
            <h2 className="font-bold text-sm text-slate-300">🏆 ჩემი ქვიზების შედეგები</h2>
            {attempts.length === 0 && <p className="text-xs text-slate-500">ჯერ არ ჩაგიბარებიათ ქვიზი.</p>}
            {attempts.map((a) => (
              <div key={a._id} className="flex justify-between text-xs bg-slate-950 p-2 rounded-lg">
                <span className="truncate pr-2">{a.lessonTitle}</span>
                <span className="text-emerald-400 font-bold">{a.score}/{a.total}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {selectedLesson && (
            <>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
                <span className="text-xs text-sky-400">{selectedLesson.subject}</span>
                <h2 className="text-xl font-bold">{selectedLesson.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{selectedLesson.content}</p>
                <button onClick={generateQuiz} disabled={loading} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-semibold cursor-pointer">
                  {loading ? 'AI მუშაობს...' : '✨ შექმენი AI ქვიზი ამ გაკვეთილიდან'}
                </button>
              </div>

              {aiError && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{aiError}</div>}

              {quiz && (
                <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-6 space-y-4">
                  <h3 className="font-bold text-amber-300">AI გენერირებული ტესტი</h3>
                  {quiz.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-2">
                      <p className="text-sm font-medium">{qIdx + 1}. {q.question}</p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={`text-left p-2.5 rounded-xl border text-xs cursor-pointer ${
                              answers[qIdx] === oIdx ? 'bg-sky-600/30 border-sky-400' : 'bg-slate-950 border-slate-800'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button onClick={submitQuiz} className="px-5 py-2 rounded-xl bg-emerald-600 text-xs font-semibold cursor-pointer">
                    შემოწმება და შენახვა
                  </button>
                  {quizResult && <p className="text-sm font-bold text-emerald-400">{quizResult}</p>}
                </div>
              )}

              <form onSubmit={askTutor} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
                <h3 className="font-bold text-sky-300">💬 ჰკითხე AI ტუტორს</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tutorQuestion}
                    onChange={(e) => setTutorQuestion(e.target.value)}
                    placeholder="რა ვერ გაიგე ამ გაკვეთილში?"
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  />
                  <button type="submit" disabled={loading} className="px-4 py-2 rounded-xl bg-sky-600 text-sm font-medium cursor-pointer">
                    კითხვა
                  </button>
                </div>
                {tutorAnswer && (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm whitespace-pre-wrap leading-relaxed">
                    {tutorAnswer}
                  </div>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
