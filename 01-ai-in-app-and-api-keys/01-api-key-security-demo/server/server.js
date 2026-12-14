import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// სტატუსის შემოწმება: ბრაუზერი იგებს მხოლოდ მზადაა თუ არა გასაღები, თვითონ გასაღებს — არასდროს!
app.get('/api/ai/status', (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const configured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  res.json({
    configured,
    model: MODEL,
    maskedKey: configured ? `${apiKey.slice(0, 6)}...${apiKey.slice(-4)}` : null,
  });
});

// უსაფრთხო Proxy Endpoint: GEMINI_API_KEY რჩება სერვერზე
app.post('/api/ai/ask', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ message: 'გთხოვთ შეიყვანოთ კითხვა (prompt)' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      message: 'GEMINI_API_KEY არ არის მითითებული server/.env ფაილში.',
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt.trim(),
      config: {
        systemInstruction: 'უპასუხე მოკლედ, გასაგებად და ქართულ ენაზე.',
      },
    });

    res.json({
      answer: response.text,
      model: MODEL,
      handledBy: 'Express Backend Proxy (API Key Hidden)',
    });
  } catch (err) {
    res.status(500).json({
      message: 'Gemini API შეცდომა',
      error: err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI Proxy Server: http://localhost:${PORT}`);
});
