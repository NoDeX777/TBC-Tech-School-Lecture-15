import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'სახელი აუცილებელია'], trim: true },
    email: { type: String, required: [true, 'ელფოსტა აუცილებელია'], unique: true, lowercase: true, trim: true },
    password: { type: String, required: [true, 'პაროლი აუცილებელია'], minlength: 6, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
