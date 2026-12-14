import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    diet: { type: String, default: 'სტანდარტული' },
    prepMinutes: { type: Number, default: 20 },
    calories: { type: Number, default: 350 },
    ingredientsUsed: [{ type: String }],
    steps: [{ type: String }],
    chefTip: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Recipe', recipeSchema);
