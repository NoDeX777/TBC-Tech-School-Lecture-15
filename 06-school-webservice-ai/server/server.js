import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dns from 'node:dns';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import User from './models/User.js';
import Lesson from './models/Lesson.js';
import QuizAttempt from './models/QuizAttempt.js';
import { protect, authorize } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });

async function seedLessonsIfEmpty() {
  if ((await Lesson.countDocuments()) > 0) return;
  await Lesson.insertMany([
    {
      title: 'JWT ავტორიზაცია და bcryptjs',
      subject: 'Backend Security',
      content:
        'პაროლები ბაზაში არასდროს ინახება ღია ტექსტად; ვიყენებთ bcryptjs ჰეშირებას მარილით (salt rounds = 10). წარმატებული ლოგინის შემდეგ სერვერი ქმნის JWT ტოკენს (Header.Payload.Signature), რომელსაც კლიენტი აგზავნის Authorization: Bearer <token> ჰედერში.',
    },
    {
      title: 'API გასაღებების დაცვა და Gemini Proxy',
      subject: 'AI Engineering',
      content:
        'GEMINI_API_KEY არასდროს უნდა ჩაიწეროს Front End კოდში. React-ი მოთხოვნას აგზავნის ჩვენს Express სერვერზე, ხოლო Express-ი .env ფაილიდან კითხულობს API გასაღებს და უკავშირდება Gemini API-ს.',
    },
    {
      title: 'React Protected Routes და Context API',
      subject: 'Frontend Architecture',
      content:
        'ProtectedRoute კომპონენტი ამოწმებს ავტორიზებულია თუ არა მომხმარებელი AuthContext-ში. თუ ტოკენი არ არსებობს, მომხმარებელი ავტომატურად გადამისამართდება /login გვერდზე Navigate კომპონენტით.',
    },
  ]);
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'student' } = req.body;
    const exists = await User.findOne({ email: email?.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'ეს ელფოსტა დაკავებულია' });
    const safeRole = role === 'teacher' ? 'teacher' : 'student';
    const user = await User.create({ name, email, password, role: safeRole });
    res.status(201).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'ელფოსტა ან პაროლი არასწორია' });
    }
    res.json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', protect, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role });
});

// გაკვეთილები (დაცული მარშრუტები)
app.get('/api/lessons', protect, async (req, res) => {
  const lessons = await Lesson.find().sort({ createdAt: -1 });
  res.json(lessons);
});

app.post('/api/lessons', protect, authorize('teacher'), async (req, res) => {
  try {
    const { title, subject, content } = req.body;
    const lesson = await Lesson.create({ title, subject, content });
    res.status(201).json(lesson);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// AI ტუტორი გაკვეთილის კონტექსტით
app.post('/api/lessons/:id/tutor', protect, async (req, res) => {
  const { question } = req.body;
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) return res.status(404).json({ message: 'გაკვეთილი ვერ მოიძებნა' });
  if (!question?.trim()) return res.status(400).json({ message: 'შეიყვანეთ შეკითხვა' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: question.trim(),
      config: {
        systemInstruction: `შენ ხარ TBC Tech School-ის AI ტუტორი. მოსწავლის სახელია ${req.user.name}.
უპასუხე მხოლოდ ამ გაკვეთილის თემაზე დაყრდნობით ქართულად, მარტივი მაგალითით:
სათაური: ${lesson.title}
მასალა: ${lesson.content}`,
      },
    });
    res.json({ answer: response.text });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// AI ქვიზის გენერატორი Structured JSON-ით
const quizSchema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
        },
        required: ['question', 'options', 'correctIndex'],
      },
    },
  },
  required: ['questions'],
};

app.post('/api/lessons/:id/quiz', protect, async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) return res.status(404).json({ message: 'გაკვეთილი ვერ მოიძებნა' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `შექმენი ზუსტად 3 მრავალვარიანტიანი ტესტ-კითხვა (თითოში 4 სავარაუდო პასუხი) ამ გაკვეთილზე:\n${lesson.title}\n${lesson.content}`,
      config: {
        systemInstruction: 'ყველა კითხვა და სავარაუდო პასუხი დაწერე ქართულ ენაზე. correctIndex უნდა იყოს 0-დან 3-მდე.',
        responseMimeType: 'application/json',
        responseJsonSchema: quizSchema,
      },
    });
    res.json(JSON.parse(response.text));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/attempts', protect, async (req, res) => {
  const { lessonId, lessonTitle, score, total } = req.body;
  const attempt = await QuizAttempt.create({
    student: req.user._id,
    lesson: lessonId,
    lessonTitle,
    score,
    total,
  });
  res.status(201).json(attempt);
});

app.get('/api/attempts', protect, async (req, res) => {
  const attempts = await QuizAttempt.find({ student: req.user._id }).sort({ createdAt: -1 });
  res.json(attempts);
});

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await seedLessonsIfEmpty();
    console.log('MongoDB Atlas დაკავშირდა (School WebService AI)');
    app.listen(PORT, () => console.log(`School AI Server: http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB შეცდომა:', err.message));
