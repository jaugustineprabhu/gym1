import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createExpressApp } from './server/app.ts';
import { connectMongoIfConfigured } from './server/models/mongooseSchemas.ts';
import { getDb } from './server/db/store.ts';

async function startServer() {
  const app = createExpressApp();
  const PORT = Number(process.env.PORT) || 3000;

  // Initialize local persistent document store & connect MongoDB when MONGODB_URI is configured
  getDb();
  void connectMongoIfConfigured();

  // Serve static assets from public/ (including downloadable PDF documentation)
  const publicPath = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicPath)) {
    app.use(express.static(publicPath));
  }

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
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FITNEX PRO server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FITNEX PRO server:', err);
  process.exit(1);
});
