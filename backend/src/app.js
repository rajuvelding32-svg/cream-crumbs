import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import { sendSuccess } from './utils/apiResponse.js';

export function createApp() {
  const app = express();

  // Required behind Vercel / reverse proxies so express-rate-limit reads client IP safely
  app.set('trust proxy', 1);

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (allowedOrigins.includes('http://localhost:5173') && !allowedOrigins.includes('http://127.0.0.1:5173')) {
    allowedOrigins.push('http://127.0.0.1:5173');
  }
  const corsOrigin = allowedOrigins.includes('*') ? true : allowedOrigins;

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/', (_req, res) => {
    return sendSuccess(res, {
      service: 'cream-and-crumbs-api',
      status: 'ok',
      health: '/api/v1/health',
      supabaseConfigured: Boolean(env.supabaseUrl && env.supabaseServiceRoleKey),
    });
  });

  app.get('/api/v1/health', (_req, res) => {
    return sendSuccess(res, {
      service: 'cream-and-crumbs-api',
      status: 'ok',
      supabaseConfigured: Boolean(env.supabaseUrl && env.supabaseServiceRoleKey),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/store', storeRoutes);
  app.use('/api/v1/customer', customerRoutes);
  app.use('/api/v1/staff', staffRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
