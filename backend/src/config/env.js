import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  trustProxy: process.env.TRUST_PROXY === '1' ? 1 : false,

  db: {
    connectionString: process.env.DATABASE_URL || '',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  },

  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    bucket: process.env.SUPABASE_STORAGE_BUCKET || 'academic-pdfs',
  },

  session: {
    cookieName: process.env.SESSION_COOKIE_NAME || 'ktu_session',
    ttlHours: Number(process.env.SESSION_TTL_HOURS || 24),
  },

  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),

  storage: {
    dir: path.resolve(backendRoot, process.env.STORAGE_DIR || './uploads'),
    maxPdfBytes: Number(process.env.MAX_PDF_MB || 20) * 1024 * 1024,
  },
};

export const useSupabaseStorage = Boolean(env.supabase.url && env.supabase.serviceRoleKey);
