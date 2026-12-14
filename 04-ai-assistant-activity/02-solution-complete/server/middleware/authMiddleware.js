import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'წვდომა აკრძალულია: ტოკენი არ მოიძებნა' });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'მომხმარებელი აღარ არსებობს' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'ტოკენი არავალიდურია ან ვადაგასულია' });
  }
}
