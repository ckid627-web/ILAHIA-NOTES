import crypto from 'node:crypto';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: env.session.ttlHours * 60 * 60 * 1000,
  };
}

/**
 * Creates a server-side session in PostgreSQL.
 * Only the SHA-256 hash of the token is stored, never the raw token.
 */
export async function createSession(userId, executor = pool) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + env.session.ttlHours * 60 * 60 * 1000);

  await executor.query(
    'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [userId, tokenHash, expiresAt]
  );

  return { rawToken, expiresAt };
}

export async function findActiveSessionUser(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const tokenHash = hashToken(rawToken);

  const { rows } = await pool.query(
    `SELECT
       u.id,
       u.full_name AS "fullName",
       u.email,
       u.department,
       u.account_status AS "accountStatus",
       r.name AS role,
       s.id AS "sessionId",
       s.expires_at AS "expiresAt"
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     INNER JOIN roles r ON r.id = u.role_id
     WHERE s.token_hash = $1
       AND s.expires_at > NOW()
       AND u.account_status = 'active'
     LIMIT 1`,
    [tokenHash]
  );

  return rows[0] || null;
}

export async function revokeSession(rawToken, executor = pool) {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await executor.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
}

export async function revokeAllUserSessions(userId, executor = pool) {
  await executor.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
}
