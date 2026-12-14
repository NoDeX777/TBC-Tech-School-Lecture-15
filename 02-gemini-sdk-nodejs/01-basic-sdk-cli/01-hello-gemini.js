import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || apiKey === 'your_gemini_api_key_here') {
  console.error('შეცდომა: ჩასვით რეალური GEMINI_API_KEY .env ფაილში');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

async function main() {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    contents: 'მოკლედ, 3 პუნქტად ამიხსენი რა არის REST API.',
  });

  console.log('--- Gemini პასუხი ---');
  console.log(response.text);
}

main();
