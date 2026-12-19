import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import authRoutes from './routes/auth.js';
import structureRoutes from './routes/structure.js';
import resourceRoutes from './routes/resources.js';
import teacherRoutes from './routes/teacher.js';
import adminRoutes from './routes/admin.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export const app = express();

if (env.trustProxy) {
  app.set('trust proxy', env.trustProxy);
}

app.use(compression());
app.use(helmet());
app.use(
  cors({
    origin: env.frontendOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Health probe for hosting platforms (verifies API + PostgreSQL connectivity)
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'disconnected' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/structure', structureRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
