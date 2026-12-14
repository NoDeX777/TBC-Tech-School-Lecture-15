import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    priceGel: { type: Number, required: true },
    stock: { type: Number, default: 10 },
    specs: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
