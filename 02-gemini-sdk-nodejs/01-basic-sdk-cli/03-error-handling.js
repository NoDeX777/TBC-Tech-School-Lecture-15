import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

async function safeAsk(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return { ok: false, reason: 'API გასაღები არ არის კონფიგურირებული (.env)' };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      contents: prompt,
    });
    return { ok: true, text: response.text };
  } catch (err) {
    if (err.status === 429) {
      return { ok: false, reason: 'Rate Limit გადაჭარბებულია — სცადეთ მოგვიანებით' };
    }
    if (err.status === 401 || err.status === 403) {
      return { ok: false, reason: 'API გასაღები არავალიდურია' };
    }
    return { ok: false, reason: err.message || 'უცნობი API შეცდომა' };
  }
}

const result = await safeAsk('გამარჯობა Gemini!');
console.log(result);
