import { env } from '../config/env.js';
import { findActiveSessionUser } from '../services/session.js';

export async function requireAuth(req, res, next) {
  try {
    const rawToken = req.cookies?.[env.session.cookieName];
    const user = await findActiveSessionUser(rawToken);
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    req.user = user;
    req.sessionToken = rawToken;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to perform this action.' });
    }
    return next();
  };
}
