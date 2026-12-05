import express, { type Express, type Request } from 'express';
import cors from 'cors';
import apiRouter from './routes/api.ts';
import { checkDatabaseHealth } from './models/mongooseSchemas.ts';
import { getDb, hydrateDbFromMongo } from './db/store.ts';

export interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

function getAllowedOrigins(): Set<string> {
  const configured = [
    process.env.APP_URL,
    process.env.FRONTEND_URL,
    ...(process.env.CORS_ORIGINS || '').split(','),
    'https://gym1980.netlify.app',
  ]
    .map((v) => (v || '').trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return new Set(configured);
}

/**
 * Shared Express application factory used by both:
 * 1. Netlify Serverless Function (`netlify/functions/api.ts`) — NO app.listen()
 * 2. Local / AI Studio Dev Server (`server.ts`) — mounts Vite middleware & listens on port 3000
 */
export function createExpressApp(): Express {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.set('trust proxy', 1);

  // Normalize Netlify Function rewritten paths:
  // /.netlify/functions/api/health -> /api/health
  // /.netlify/functions/api/public/bootstrap -> /api/public/bootstrap
  app.use((req, _res, next) => {
    const fnPrefix = '/.netlify/functions/api';
    if (req.url === fnPrefix || req.url.startsWith(`${fnPrefix}?`)) {
      req.url = `/api${req.url.slice(fnPrefix.length)}`;
    } else if (req.url.startsWith(`${fnPrefix}/`)) {
      const rest = req.url.slice(fnPrefix.length);
      req.url = rest.startsWith('/api/') || rest === '/api' ? rest : `/api${rest}`;
    }
    next();
  });

  // Strict origin allowlist CORS (never wildcard '*' on authenticated endpoints)
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (
          allowedOrigins.has(normalized) ||
          normalized.startsWith('http://localhost:') ||
          normalized.startsWith('http://127.0.0.1:') ||
          (normalized.startsWith('https://') && normalized.endsWith('.run.app'))
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'Stripe-Signature', 'X-Razorpay-Signature'],
      exposedHeaders: ['Content-Disposition'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  // Capture raw request bytes for payment webhook signature verification (Stripe / Razorpay)
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = buf;
      },
    })
  );

  // Ensure local/tmp store is initialized and hydrate from MongoDB Atlas once per cold start
  app.use('/api', async (_req, _res, next) => {
    getDb();
    await hydrateDbFromMongo();
    next();
  });

  // Verified health endpoint — only reports database: "connected" after real MongoDB ping
  app.get('/api/health', async (_req, res) => {
    const dbHealth = await checkDatabaseHealth();
    res.json({
      success: true,
      status: 'ok',
      message: 'FITNEX PRO API is running',
      database: dbHealth.status,
      currency: 'USD',
      ...(dbHealth.hint ? { hint: dbHealth.hint } : {}),
    });
  });

  // Mount full FITNEX PRO REST API routes
  app.use('/api', apiRouter);

  // Explicit JSON 404 for unknown /api/* paths so API routes never return HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: 'API endpoint not found.',
    });
  });

  return app;
}
