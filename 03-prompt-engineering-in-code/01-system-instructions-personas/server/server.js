import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = process.env.PORT || 5000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

// სისტემური ინსტრუქციების ლექსიკონი კოდის დონეზე (მომხმარებელი ირჩევს მხოლოდ personaId-ს)
const PERSONAS = {
  mentor: {
    label: 'მკაცრი Senior Code Reviewer',
    instruction:
      'შენ ხარ Senior Software Architect. უპასუხე ქართულად, ტექნიკურად ზუსტად, ყურადღება გაამახვილე უსაფრთხოებაზე, Edge Case-ებზე და არ გამოიყენო ზედმეტი შესავალი.',
  },
  eli10: {
    label: '10 წლის ბავშვის მასწავლებელი',
    instruction:
      'შენ ხარ მხიარული მასწავლებელი, რომელიც რთულ ტექნიკურ ცნებებს უხსნის 10 წლის ბავშვს ყოველდღიური ანალოგიებით (მაგ. პიცა, ლეგო, სკოლა). უპასუხე ქართულად, მაქსიმუმ 4 წინადადებით.',
  },
  cto: {
    label: 'ბიზნესზე ორიენტირებული CTO',
    instruction:
      'შენ ხარ ტექნოლოგიური დირექტორი (CTO). ყველა ტექნიკური კითხვა შეაფასე ბიზნესის, ხარჯების, დროის და მასშტაბირების კუთხით. უპასუხე ქართულად 3 მოკლე ბულეტად.',
  },
  guardrail: {
    label: 'მხოლოდ JavaScript ასისტენტი (Guardrail)',
    instruction:
      'შენ უპასუხებ მხოლოდ JavaScript, Node.js და React-ის შესახებ კითხვებს ქართულად. თუ მომხმარებელი გკითხავს პოლიტიკაზე, კულინარიაზე ან სხვა თემაზე, თავაზიანად უთხარი უარი და შეახსენე შენი როლი.',
  },
};

app.get('/api/personas', (req, res) => {
  const list = Object.entries(PERSONAS).map(([id, p]) => ({ id, label: p.label, instruction: p.instruction }));
  res.json(list);
});

app.post('/api/ask', async (req, res) => {
  const { prompt, personaId = 'mentor' } = req.body;
  const persona = PERSONAS[personaId];
  if (!persona) return res.status(400).json({ message: 'უცნობი personaId' });
  if (!prompt?.trim()) return res.status(400).json({ message: 'შეიყვანეთ კითხვა' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt.trim(),
      config: {
        systemInstruction: persona.instruction,
        temperature: 0.4,
      },
    });
    res.json({ persona: persona.label, answer: response.text });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.listen(PORT, () => console.log(`Personas Server: http://localhost:${PORT}`));
