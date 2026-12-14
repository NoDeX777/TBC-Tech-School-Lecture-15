import express from 'express';
import Recipe from '../models/Recipe.js';
import { protect } from '../middleware/authMiddleware.js';
// TODO 1: შემოიტანეთ { GoogleGenAI, Type } '@google/genai'-დან

const router = express.Router();
router.use(protect);

router.get('/', async (req, res) => {
  const recipes = await Recipe.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(recipes);
});

router.post('/generate', async (req, res) => {
  const { ingredients, diet = 'სტანდარტული' } = req.body;
  if (!ingredients?.trim()) {
    return res.status(400).json({ message: 'შეიყვანეთ პროდუქტები' });
  }

  // TODO 2: შეამოწმეთ process.env.GEMINI_API_KEY და გამოიძახეთ Gemini API
  //         systemInstruction-ითა და responseMimeType: 'application/json'-ით
  // TODO 3: შეინახეთ მიღებული რეცეპტი MongoDB-ში Recipe.create({ ...data, owner: req.user._id })

  return res.status(501).json({
    message: 'TODO: დაასრულეთ Gemini API ინტეგრაცია recipeRoutes.js-ში',
  });
});

router.delete('/:id', async (req, res) => {
  const deleted = await Recipe.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!deleted) return res.status(404).json({ message: 'რეცეპტი ვერ მოიძებნა' });
  res.json({ message: 'წაიშალა' });
});

export default router;
