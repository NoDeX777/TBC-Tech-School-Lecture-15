import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import Recipe from '../models/Recipe.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const recipeJsonSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    prepMinutes: { type: Type.INTEGER },
    calories: { type: Type.INTEGER },
    ingredientsUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
    steps: { type: Type.ARRAY, items: { type: Type.STRING } },
    chefTip: { type: Type.STRING },
  },
  required: ['title', 'prepMinutes', 'calories', 'ingredientsUsed', 'steps', 'chefTip'],
};

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;
  return new GoogleGenAI({ apiKey });
}

router.get('/', async (req, res) => {
  const recipes = await Recipe.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(recipes);
});

router.post('/generate', async (req, res) => {
  const { ingredients, diet = 'სტანდარტული' } = req.body;
  if (!ingredients?.trim()) {
    return res.status(400).json({ message: 'გთხოვთ შეიყვანოთ ინგრედიენტები' });
  }

  const ai = getAI();
  if (!ai) {
    return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `პროდუქტები: ${ingredients.trim()}. დიეტის ტიპი: ${diet}. შექმენი ერთი რეალისტური და გემრიელი რეცეპტი.`,
      config: {
        systemInstruction:
          'შენ ხარ პროფესიონალი ქართველი შეფ-მზარეული და ნუტრიციოლოგი. შექმენი რეცეპტი მხოლოდ მოწოდებული პროდუქტებისა და საბაზისო სანელებლების (მარილი, წიწაკა, ზეთი, წყალი) გამოყენებით. ყველა ველი დაწერე ქართულ ენაზე.',
        responseMimeType: 'application/json',
        responseJsonSchema: recipeJsonSchema,
        temperature: 0.7,
      },
    });

    const parsed = JSON.parse(response.text);
    const saved = await Recipe.create({
      ...parsed,
      diet,
      owner: req.user._id,
    });

    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: 'რეცეპტის გენერაცია ვერ მოხერხდა', error: err.message });
  }
});

// ჩაშენებული Mini AI Sous-Chef Chat კონკრეტულ რეცეპტზე
router.post('/:id/ask', async (req, res) => {
  const { question } = req.body;
  if (!question?.trim()) return res.status(400).json({ message: 'დასვით შეკითხვა' });

  const recipe = await Recipe.findOne({ _id: req.params.id, owner: req.user._id });
  if (!recipe) return res.status(404).json({ message: 'რეცეპტი ვერ მოიძებნა' });

  const ai = getAI();
  if (!ai) return res.status(503).json({ message: 'ჩასვით GEMINI_API_KEY server/.env ფაილში' });

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: question.trim(),
      config: {
        systemInstruction: `შენ ხარ SmartChef Sous-Chef. მომხმარებელი გეკითხება შემდეგ რეცეპტზე:
სათაური: ${recipe.title}
ინგრედიენტები: ${recipe.ingredientsUsed.join(', ')}
ნაბიჯები: ${recipe.steps.join(' | ')}
უპასუხე მოკლედ, პრაქტიკულად და ქართულად.`,
      },
    });
    res.json({ answer: response.text });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  const deleted = await Recipe.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!deleted) return res.status(404).json({ message: 'რეცეპტი ვერ მოიძებნა' });
  res.json({ message: 'წაიშალა', id: req.params.id });
});

export default router;
