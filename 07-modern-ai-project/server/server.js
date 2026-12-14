import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dns from 'node:dns';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import User from './models/User.js';
import InterviewAttempt from './models/InterviewAttempt.js';
import { protect } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());

const signToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '2h' });

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await User.findOne({ email: email?.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'ეს ელფოსტა უკვე გამოყენებულია' });
    const user = await User.create({ name, email, password });
    res.status(201).json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'არასწორი ელფოსტა ან პაროლი' });
    }
    res.json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', protect, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email });
});

app.get('/api/interview/history', protect, async (req, res) => {
  const attempts = await InterviewAttempt.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(attempts);
});

app.post('/api/interview/question', protect, async (req, res) => {
  const { roleTrack = 'Full-Stack MERN', level = 'Junior' } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `დამისვი ერთი რეალისტური ტექნიკური ინტერვიუს კითხვა პოზიციაზე: ${roleTrack}, დონე: ${level}.`,
      config: {
        systemInstruction: 'შენ ხარ Senior Tech Lead ინტერვიუერი. დაწერე მხოლოდ ერთი მკაფიო, პრაქტიკული კითხვა ქართულად (პასუხის გარეშე).',
        temperature: 0.9,
      },
    });
    res.json({ question: response.text.trim() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const evaluationSchema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.INTEGER, description: 'ქულა 0-დან 100-მდე' },
    verdict: { type: Type.STRING, description: 'მოკლე შეფასება, მაგ. Strong Hire / Good / Needs Work' },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
    idealAnswer: { type: Type.STRING },
  },
  required: ['score', 'verdict', 'strengths', 'improvements', 'idealAnswer'],
};

app.post('/api/interview/evaluate', protect, async (req, res) => {
  const { roleTrack, level, question, userAnswer } = req.body;
  if (!question?.trim() || !userAnswer?.trim()) {
    return res.status(400).json({ message: 'კითხვა და პასუხი სავალდებულოა' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `პოზიცია: ${roleTrack} (${level})
კითხვა: ${question}
კანდიდატის პასუხი: ${userAnswer}`,
      config: {
        systemInstruction:
          'შენ ხარ ტექნიკური ინტერვიუერი. ობიექტურად და კონსტრუქციულად შეაფასე კანდიდატის პასუხი ქართულად. დააბრუნე სტრუქტურირებული JSON შეფასება.',
        responseMimeType: 'application/json',
        responseJsonSchema: evaluationSchema,
        temperature: 0.3,
      },
    });

    const evalData = JSON.parse(response.text);
    const saved = await InterviewAttempt.create({
      owner: req.user._id,
      roleTrack,
      level,
      question,
      userAnswer,
      ...evalData,
    });
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: 'შეფასების შეცდომა', error: err.message });
  }
});

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Atlas დაკავშირდა (SkillForge AI)');
    app.listen(PORT, () => console.log(`SkillForge AI Server: http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB შეცდომა:', err.message));
