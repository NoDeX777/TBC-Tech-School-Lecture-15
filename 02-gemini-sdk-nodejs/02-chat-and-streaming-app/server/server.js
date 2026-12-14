import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dns from 'node:dns';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import User from './models/User.js';
import ChatMessage from './models/ChatMessage.js';
import { protect } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: CLIENT_URL, allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());

const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await User.findOne({ email: email?.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'ეს ელფოსტა დაკავებულია' });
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

// ჩატის ისტორიის წამოღება და წაშლა
app.get('/api/chat/history', protect, async (req, res) => {
  const messages = await ChatMessage.find({ owner: req.user._id }).sort({ createdAt: 1 });
  res.json(messages);
});

app.delete('/api/chat/history', protect, async (req, res) => {
  await ChatMessage.deleteMany({ owner: req.user._id });
  res.json({ message: 'ისტორია გასუფთავდა' });
});

// Multi-turn Streaming Endpoint (Server-Sent Events)
app.post('/api/chat/stream', protect, async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) {
    return res.status(400).json({ message: 'შეიყვანეთ შეტყობინება' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'GEMINI_API_KEY არ არის მითითებული .env ფაილში' });
  }

  // SSE ჰედერები რეალურ დროში სტრიმინგისთვის
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const previousMessages = await ChatMessage.find({ owner: req.user._id }).sort({ createdAt: 1 }).limit(20);
    const history = previousMessages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const ai = new GoogleGenAI({ apiKey });
    const chat = ai.chats.create({
      model: MODEL,
      history,
      config: {
        systemInstruction: `შენ ხარ მეგობრული Node.js და React მენტორი. მოსწავლის სახელია ${req.user.name}. უპასუხე ქართულად, მოკლედ და გასაგებად.`,
      },
    });

    await ChatMessage.create({ owner: req.user._id, role: 'user', text: message.trim() });

    const stream = await chat.sendMessageStream({ message: message.trim() });
    let fullResponse = '';

    for await (const chunk of stream) {
      if (chunk.text) {
        fullResponse += chunk.text;
        res.write(`data: ${JSON.stringify({ chunk: chunk.text })}\n\n`);
      }
    }

    await ChatMessage.create({ owner: req.user._id, role: 'model', text: fullResponse });
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
});

if (!process.env.MONGO_URI) process.exit(1);
if (process.env.MONGO_URI.startsWith('mongodb+srv://')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Atlas დაკავშირდა (Streaming Chat)');
    app.listen(PORT, () => console.log(`Streaming Chat Server: http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB შეცდომა:', err.message));
