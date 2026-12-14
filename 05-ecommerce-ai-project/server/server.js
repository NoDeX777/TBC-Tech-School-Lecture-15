import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dns from 'node:dns';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import User from './models/User.js';
import Product from './models/Product.js';
import Order from './models/Order.js';
import { protect } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());

const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });

async function seedProductsIfEmpty() {
  const count = await Product.countDocuments();
  if (count > 0) return;
  await Product.insertMany([
    { name: 'ZenBook 14 OLED', category: 'Laptops', priceGel: 2890, stock: 7, specs: '16GB RAM, 512GB SSD, Intel Core Ultra 5, წონა 1.2კგ — იდეალურია კოდინგისთვის' },
    { name: 'MacBook Air M3', category: 'Laptops', priceGel: 3890, stock: 4, specs: '16GB RAM, 512GB SSD, 18 სთ ბატარეა — პროგრამირება და დიზაინი' },
    { name: 'Keychron K2 Mechanical', category: 'Accessories', priceGel: 320, stock: 15, specs: 'Wireless/USB-C მექანიკური კლავიატურა Brown სვიჩებით' },
    { name: 'Sony WH-1000XM5', category: 'Audio', priceGel: 1150, stock: 9, specs: 'აქტიური ხმაურის ჩახშობა (ANC), 30 სთ მუშაობა' },
    { name: 'LG UltraWide 29"', category: 'Monitors', priceGel: 890, stock: 6, specs: '2560x1080 IPS, USB-C, იდეალურია მულტითასქინგისთვის' },
    { name: 'Logitech MX Master 3S', category: 'Accessories', priceGel: 360, stock: 12, specs: 'ერგონომიული მაუსი დეველოპერებისთვის, ჩუმი კლიკი' },
  ]);
}

// Auth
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

// Public Products
app.get('/api/products', async (req, res) => {
  const products = await Product.find().sort({ priceGel: 1 });
  res.json(products);
});

// Protected Orders
app.get('/api/orders', protect, async (req, res) => {
  const orders = await Order.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

app.post('/api/orders', protect, async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'კალათა ცარიელია' });
  }
  const productIds = items.map((i) => i.productId);
  const dbProducts = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

  let totalGel = 0;
  const orderItems = [];
  for (const item of items) {
    const dbProduct = productMap.get(String(item.productId));
    if (!dbProduct) continue;
    const qty = Math.max(1, Number(item.quantity || 1));
    totalGel += dbProduct.priceGel * qty;
    orderItems.push({ productId: dbProduct._id, name: dbProduct.name, priceGel: dbProduct.priceGel, quantity: qty });
  }

  const order = await Order.create({ owner: req.user._id, items: orderItems, totalGel });
  res.status(201).json(order);
});

// Protected AI Shopping Assistant (Context Injection from MongoDB)
const recommendSchema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING, description: 'მეგობრული კონსულტაცია ქართულად' },
    recommendedProductIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'მხოლოდ კატალოგში არსებული შესაბამისი პროდუქტების ზუსტი _id-ები',
    },
  },
  required: ['reply', 'recommendedProductIds'],
};

app.post('/api/ai/recommend', protect, async (req, res) => {
  const { query } = req.body;
  if (!query?.trim()) return res.status(400).json({ message: 'დაწერეთ რა გჭირდებათ' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const products = await Product.find({ stock: { $gt: 0 } });
    const catalogContext = products
      .map((p) => `ID: ${p._id} | ${p.name} | კატეგორია: ${p.category} | ფასი: ${p.priceGel} ლარი | ${p.specs}`)
      .join('\n');

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `მომხმარებლის (${req.user.name}) მოთხოვნა: ${query.trim()}`,
      config: {
        systemInstruction: `შენ ხარ GeorgianTech Shop-ის AI კონსულტანტი.
გამოიყენე მხოლოდ ქვემოთ მოცემული მაღაზიის კატალოგი. არ გამოიგონო პროდუქტები ან ფასები!
კატალოგი:
${catalogContext}

დააბრუნე JSON პასუხი ქართულად და recommendedProductIds მასივში ჩასვი მხოლოდ შესაბამისი პროდუქტების ზუსტი ID-ები.`,
        responseMimeType: 'application/json',
        responseJsonSchema: recommendSchema,
        temperature: 0.3,
      },
    });

    const result = JSON.parse(response.text);
    const validIds = new Set(products.map((p) => String(p._id)));
    result.recommendedProductIds = result.recommendedProductIds.filter((id) => validIds.has(id));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'AI კონსულტანტის შეცდომა', error: err.message });
  }
});

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await seedProductsIfEmpty();
    console.log('MongoDB Atlas დაკავშირდა (E-Commerce AI)');
    app.listen(PORT, () => console.log(`E-Commerce AI Server: http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB შეცდომა:', err.message));
