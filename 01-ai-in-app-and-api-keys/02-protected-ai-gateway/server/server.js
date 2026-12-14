import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dns from 'node:dns';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import User from './models/User.js';
import { protect } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const AI_QUOTA = Number(process.env.AI_DAILY_QUOTA || 15);

app.use(
  cors({
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

function signToken(user) {
  return jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });
}

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'ყველა ველი სავალდებულოა' });
    }
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'ეს ელფოსტა უკვე რეგისტრირებულია' });

    const user = await User.create({ name, email, password });
    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, aiRequestsUsed: user.aiRequestsUsed, quota: AI_QUOTA },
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
    const token = signToken(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, aiRequestsUsed: user.aiRequestsUsed, quota: AI_QUOTA },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', protect, (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    aiRequestsUsed: req.user.aiRequestsUsed,
    quota: AI_QUOTA,
  });
});

// Protected AI Gateway Route (მხოლოდ JWT ავტორიზებული მომხმარებლებისთვის + კვოტის კონტროლი)
app.post('/api/ai/ask', protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt?.trim()) {
    return res.status(400).json({ message: 'შეიყვანეთ შეკითხვა' });
  }

  if (req.user.aiRequestsUsed >= AI_QUOTA) {
    return res.status(429).json({
      message: `AI მოთხოვნების ლიმიტი (${AI_QUOTA}) ამოწურულია თქვენს ანგარიშზე.`,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'GEMINI_API_KEY არ არის გაწერილი server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt.trim(),
      config: {
        systemInstruction: `შენ ხარ უსაფრთხო AI ასისტენტი. უპასუხე მოკლედ ქართულად. მომხმარებლის სახელია ${req.user.name}.`,
      },
    });

    req.user.aiRequestsUsed += 1;
    await req.user.save();

    res.json({
      answer: response.text,
      aiRequestsUsed: req.user.aiRequestsUsed,
      quota: AI_QUOTA,
    });
  } catch (err) {
    res.status(500).json({ message: 'Gemini API შეცდომა', error: err.message });
  }
});

if (!process.env.MONGO_URI) {
  console.error('შეცდომა: MONGO_URI არ არის მითითებული .env ფაილში');
  process.exit(1);
}

// Node.js-ის c-ares DNS რეზოლვერი Windows-ზე ზოგჯერ ვერ კითხულობს SRV ჩანაწერებს ლოკალური DNS-იდან
if (process.env.MONGO_URI.startsWith('mongodb+srv://')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Atlas წარმატებით დაკავშირდა (Protected AI Gateway)');
    app.listen(PORT, () => console.log(`Gateway Server: http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB შეცდომა:', err.message));
