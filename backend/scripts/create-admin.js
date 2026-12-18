import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcrypt';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

/**
 * One-time secure Admin provisioning script (PostgreSQL / Supabase).
 * There is NO public Admin registration route and NO default password.
 *
 * Usage:
 *   npm run create-admin
 */

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const fullName = (process.env.ADMIN_NAME || (await rl.question('Admin full name: '))).trim();
    const email = (process.env.ADMIN_EMAIL || (await rl.question('Admin email: ')))
      .trim()
      .toLowerCase();
    const password =
      process.env.ADMIN_PASSWORD || (await rl.question('Admin password (min 10 chars): '));

    if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Valid full name and email are required.');
    }
    if (!password || password.length < 10) {
      throw new Error('Password must be at least 10 characters long.');
    }

    const { rows: roles } = await pool.query('SELECT id FROM roles WHERE name = $1 LIMIT 1', [
      'admin',
    ]);
    if (!roles[0]) {
      throw new Error('Admin role missing. Run database/seed.sql first.');
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    const { rows } = await pool.query(
      `INSERT INTO users (role_id, full_name, email, password_hash, account_status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING id`,
      [roles[0].id, fullName, email, passwordHash]
    );

    console.log(`Admin account created (id=${rows[0].id}, email=${email}).`);
  } finally {
    rl.close();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Failed to create admin:', err.message);
  process.exit(1);
});
