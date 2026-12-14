import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

async function runWithTemperature(tempLabel, temperature) {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: 'მოიფიქრე 1 კრეატიული სლოგანი ქართული ტექნოლოგიური სკოლისთვის.',
    config: {
      temperature,
      maxOutputTokens: 120,
      topP: 0.9,
      systemInstruction: 'უპასუხე მხოლოდ 1 მოკლე წინადადებით ქართულად.',
    },
  });

  console.log(`[${tempLabel} | temperature=${temperature}]: ${response.text.trim()}`);
}

async function main() {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    console.error('გთხოვთ მიუთითოთ GEMINI_API_KEY .env ფაილში');
    process.exit(1);
  }

  // დაბალი temperature -> უფრო ზუსტი და პროგნოზირებადი პასუხი
  await runWithTemperature('ლოგიკური', 0.1);
  // მაღალი temperature -> უფრო კრეატიული პასუხი
  await runWithTemperature('კრეატიული', 1.4);
}

main();
