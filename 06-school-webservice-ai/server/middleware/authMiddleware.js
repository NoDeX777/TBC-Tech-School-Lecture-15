import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'ავტორიზაცია აუცილებელია' });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'მომხმარებელი ვერ მოიძებნა' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'არავალიდური ტოკენი' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'ამ მოქმედების უფლება არ გაქვთ (საჭიროა მასწავლებლის როლი)' });
    }
    next();
  };
}
