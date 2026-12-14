import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'model'], required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('ChatMessage', messageSchema);
