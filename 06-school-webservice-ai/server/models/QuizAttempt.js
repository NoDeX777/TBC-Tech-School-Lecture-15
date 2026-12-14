import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
    lessonTitle: String,
    score: Number,
    total: Number,
  },
  { timestamps: true }
);

export default mongoose.model('QuizAttempt', quizAttemptSchema);
