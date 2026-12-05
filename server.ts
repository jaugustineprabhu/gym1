import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import apiRouter from './server/routes/api.ts';
import { connectMongoIfConfigured } from './server/models/mongooseSchemas.ts';
import { getDb } from './server/db/store.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);

  // Safe origin-reflecting CORS for same-origin / configured app URL (no wildcard on authenticated routes)
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const allowed = process.env.APP_URL;
        if (
          origin.includes('localhost') ||
          origin.includes('127.0.0.1') ||
          origin.includes('.run.app') ||
          (allowed && origin === allowed)
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Initialize local persistent document store & connect MongoDB when MONGODB_URI is configured
  getDb();
  void connectMongoIfConfigured();

  // Health & API routes
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'FITNEX PRO MERN Backend', currency: 'USD' });
  });

  app.use('/api', apiRouter);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FITNEX PRO MERN server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FITNEX PRO server:', err);
  process.exit(1);
});
