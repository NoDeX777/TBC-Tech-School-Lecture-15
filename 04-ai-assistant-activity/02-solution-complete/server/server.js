import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dns from 'node:dns';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import User from './models/User.js';
import recipeRoutes from './routes/recipeRoutes.js';
import { protect } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'ყველა ველი სავალდებულოა' });
    }
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'ეს ელფოსტა უკვე რეგისტრირებულია' });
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
      return res.status(401).json({ message: 'ელფოსტა ან პაროლი არასწორია' });
    }
    res.json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', protect, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email });
});

app.use('/api/recipes', recipeRoutes);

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
    console.log('MongoDB Atlas დაკავშირდა (SmartChef Solution)');
    app.listen(PORT, () => console.log(`SmartChef Solution Server: http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB შეცდომა:', err.message));
