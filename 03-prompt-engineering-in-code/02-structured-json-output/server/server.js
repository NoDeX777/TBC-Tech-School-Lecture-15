import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
const PORT = process.env.PORT || 5000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

// Gemini-ს ვაიძულებთ დააბრუნოს მკაცრად განსაზღვრული JSON სტრუქტურა
const studyPlanSchema = {
  type: Type.OBJECT,
  properties: {
    topicTitle: { type: Type.STRING, description: 'თემის სახელწოდება ქართულად' },
    difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
    estimatedHours: { type: Type.NUMBER },
    keyConcepts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          stepNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          practiceTask: { type: Type.STRING },
        },
        required: ['stepNumber', 'title', 'practiceTask'],
      },
    },
  },
  required: ['topicTitle', 'difficulty', 'estimatedHours', 'keyConcepts', 'steps'],
};

app.post('/api/study-plan', async (req, res) => {
  const { topic, level = 'Beginner' } = req.body;
  if (!topic?.trim()) return res.status(400).json({ message: 'შეიყვანეთ სასწავლო თემა' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `შექმენი 4-ნაბიჯიანი პრაქტიკული სასწავლო გეგმა თემაზე: "${topic.trim()}", დონე: ${level}.`,
      config: {
        systemInstruction: 'შენ ხარ IT აკადემიის მეთოდისტი. ყველა ტექსტი ჩაწერე ქართულად, ლაკონურად და პრაქტიკულად.',
        responseMimeType: 'application/json',
        responseJsonSchema: studyPlanSchema,
      },
    });

    const structuredPlan = JSON.parse(response.text);
    res.json(structuredPlan);
  } catch (err) {
    res.status(500).json({ message: 'JSON გენერაციის შეცდომა', error: err.message });
  }
});

app.listen(PORT, () => console.log(`Structured JSON Server: http://localhost:${PORT}`));
