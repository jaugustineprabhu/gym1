import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import apiRouter from './server/routes/api.ts';
import { connectMongoIfConfigured } from './server/models/mongooseSchemas.ts';
import { getDb } from './server/db/store.ts';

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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const allowedOrigins = getAllowedOrigins();

  app.set('trust proxy', 1);

  // Strict origin allowlist CORS (no wildcard on authenticated routes)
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
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Initialize persistent document store & connect MongoDB when MONGODB_URI is configured
  getDb();
  const mongoReady = await connectMongoIfConfigured();

  // Health & API routes
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'FITNEX PRO MERN Backend',
      currency: 'USD',
      mongodbConnected: mongoReady,
    });
  });

  app.use('/api', apiRouter);

  // Explicit JSON 404 for unknown /api/* paths (never fall through to HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distPath, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(indexHtml);
      });
    } else {
      app.get('/', (_req, res) => {
        res.json({
          service: 'FITNEX PRO MERN API',
          status: 'ok',
          docs: '/api/docs',
          health: '/api/health',
        });
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FITNEX PRO MERN server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FITNEX PRO server:', err);
  process.exit(1);
});
