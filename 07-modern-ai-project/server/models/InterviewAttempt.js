import mongoose from 'mongoose';

const interviewAttemptSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    roleTrack: { type: String, required: true },
    level: { type: String, required: true },
    question: { type: String, required: true },
    userAnswer: { type: String, required: true },
    score: { type: Number, required: true },
    verdict: { type: String, required: true },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    idealAnswer: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('InterviewAttempt', interviewAttemptSchema);
