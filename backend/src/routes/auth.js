import { Router } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { createSession, getCookieOptions, revokeSession } from '../services/session.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

async function getRoleId(roleName) {
  const { rows } = await pool.query('SELECT id FROM roles WHERE name = $1 LIMIT 1', [roleName]);
  if (!rows[0]) {
    throw new AppError(500, 'System roles are not initialized. Run database/seed.sql first.');
  }
  return rows[0].id;
}

// POST /api/auth/register — Student self-registration only
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!fullName || fullName.length > 120) {
      throw new AppError(400, 'Enter a valid full name.');
    }
    if (!EMAIL_RE.test(email) || email.length > 255) {
      throw new AppError(400, 'Enter a valid email address.');
    }
    if (password.length < 8) {
      throw new AppError(400, 'Password must be at least 8 characters long.');
    }

    const roleId = await getRoleId('student');
    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

    const { rows } = await pool.query(
      `INSERT INTO users (role_id, full_name, email, password_hash, account_status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING id`,
      [roleId, fullName, email, passwordHash]
    );

    const userId = rows[0].id;
    const { rawToken } = await createSession(userId);
    res.cookie(env.session.cookieName, rawToken, getCookieOptions());

    return res.status(201).json({
      user: {
        id: userId,
        fullName,
        email,
        role: 'student',
        accountStatus: 'active',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/teacher-request — Always starts as pending until Admin approves
router.post('/teacher-request', authLimiter, async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = normalizeEmail(req.body.email);
    const department = req.body.department ? String(req.body.department).trim().slice(0, 120) : null;
    const password = String(req.body.password || '');

    if (!fullName || fullName.length > 120) {
      throw new AppError(400, 'Enter a valid full name.');
    }
    if (!EMAIL_RE.test(email) || email.length > 255) {
      throw new AppError(400, 'Enter a valid email address.');
    }
    if (password.length < 8) {
      throw new AppError(400, 'Password must be at least 8 characters long.');
    }

    const roleId = await getRoleId('teacher');
    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

    await pool.query(
      `INSERT INTO users (role_id, full_name, email, password_hash, department, account_status)
       VALUES ($1, $2, $3, $4, $5, 'pending')`,
      [roleId, fullName, email, passwordHash, department]
    );

    return res.status(201).json({
      message: 'Teacher access request submitted. Waiting for approval.',
      accountStatus: 'pending',
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!email || !password) {
      throw new AppError(400, 'Email and password are required.');
    }

    const { rows } = await pool.query(
      `SELECT
         u.id,
         u.full_name AS "fullName",
         u.email,
         u.password_hash AS "passwordHash",
         u.department,
         u.account_status AS "accountStatus",
         r.name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1
       LIMIT 1`,
      [email]
    );

    const user = rows[0];
    if (!user) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Invalid email or password.');
    }

    if (user.accountStatus === 'pending') {
      return res.status(403).json({
        code: 'PENDING_APPROVAL',
        message: 'Your teacher account is pending approval.',
      });
    }
    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        code: 'ACCOUNT_INACTIVE',
        message: 'This account is not active.',
      });
    }

    const { rawToken } = await createSession(user.id);
    res.cookie(env.session.cookieName, rawToken, getCookieOptions());

    return res.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        department: user.department,
        role: user.role,
        accountStatus: user.accountStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const rawToken = req.cookies?.[env.session.cookieName];
    await revokeSession(rawToken);
    res.clearCookie(env.session.cookieName, {
      httpOnly: true,
      secure: env.isProd,
      sameSite: 'lax',
      path: '/',
    });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      fullName: req.user.fullName,
      email: req.user.email,
      department: req.user.department,
      role: req.user.role,
      accountStatus: req.user.accountStatus,
    },
  });
});

export default router;
