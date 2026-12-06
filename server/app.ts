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

function isOriginAllowed(origin: string | undefined, allowedOrigins: Set<string>): boolean {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  return (
    allowedOrigins.has(normalized) ||
    normalized.startsWith('http://localhost:') ||
    normalized.startsWith('http://127.0.0.1:') ||
    (normalized.startsWith('https://') && normalized.endsWith('.run.app')) ||
    (normalized.startsWith('https://') && normalized.endsWith('--gym1980.netlify.app'))
  );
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
        if (isOriginAllowed(origin, allowedOrigins)) {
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

  // Verified health & connection diagnostics endpoint (/api/health and /api/diagnostics)
  const handleHealthDiagnostics = async (req: Request, res: express.Response) => {
    const forceRetry = req.query.refresh === '1' || req.query.refresh === 'true';
    const dbHealth = await checkDatabaseHealth(forceRetry);

    const requestOriginHeader = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    const forwardedHost =
      (typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'] : undefined) ||
      req.headers.host ||
      null;
    const forwardedProto =
      (typeof req.headers['x-forwarded-proto'] === 'string' ? req.headers['x-forwarded-proto'] : undefined) ||
      req.protocol ||
      'http';
    const inferredOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
    const testedOrigin = requestOriginHeader || inferredOrigin || undefined;
    const originAllowed = isOriginAllowed(testedOrigin, allowedOrigins);
    const isNetlifyRuntime = Boolean(
      process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
    );

    const checklist: { check: string; status: 'pass' | 'warn' | 'fail'; detail: string }[] = [
      {
        check: 'API Serverless Routing',
        status: 'pass',
        detail: isNetlifyRuntime
          ? 'Handled by Netlify Serverless Function returning JSON.'
          : 'Handled by local Express server returning JSON.',
      },
      {
        check: 'CORS Origin Verification',
        status: originAllowed ? 'pass' : 'fail',
        detail: originAllowed
          ? `Origin "${testedOrigin || 'same-origin'}" is verified and allowed.`
          : `Origin "${testedOrigin}" is blocked by CORS. Add it to CORS_ORIGINS or FRONTEND_URL in Netlify env vars.`,
      },
      {
        check: 'MONGODB_URI Environment Variable',
        status: dbHealth.diagnostics.configured
          ? dbHealth.diagnostics.validFormat
            ? 'pass'
            : 'fail'
          : 'warn',
        detail: !dbHealth.diagnostics.configured
          ? 'MONGODB_URI is not set; running on temporary local/tmp store.'
          : dbHealth.diagnostics.validFormat
            ? `Configured (${dbHealth.diagnostics.maskedUri}).`
            : 'MONGODB_URI is set but has an invalid format.',
      },
      {
        check: 'MongoDB Atlas Connectivity',
        status: dbHealth.connected ? 'pass' : dbHealth.diagnostics.configured ? 'fail' : 'warn',
        detail: dbHealth.connected
          ? `Connected and ping verified in ${dbHealth.diagnostics.pingMs}ms.`
          : dbHealth.hint || 'Not connected to MongoDB Atlas.',
      },
    ];

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      status: 'ok',
      message: 'FITNEX PRO API is running',
      database: dbHealth.status,
      currency: 'USD',
      ...(dbHealth.hint ? { hint: dbHealth.hint } : {}),
      diagnostics: {
        timestamp: new Date().toISOString(),
        runtime: isNetlifyRuntime ? 'netlify-functions' : 'node-server',
        nodeVersion: process.version,
        mongodb: dbHealth.diagnostics,
        origin: {
          requestOrigin: requestOriginHeader || null,
          inferredOrigin,
          requestHost: forwardedHost,
          requestProtocol: forwardedProto,
          requestPath: req.originalUrl,
          originAllowed,
          allowedOrigins: Array.from(allowedOrigins),
          allowedOriginPatterns: ['http://localhost:*', 'http://127.0.0.1:*', 'https://*.run.app', 'https://*--gym1980.netlify.app'],
        },
        environment: {
          MONGODB_URI: Boolean((process.env.MONGODB_URI || '').trim()),
          JWT_SECRET: Boolean((process.env.JWT_SECRET || '').trim()),
          FRONTEND_URL: Boolean((process.env.FRONTEND_URL || '').trim()),
          CORS_ORIGINS: Boolean((process.env.CORS_ORIGINS || '').trim()),
          APP_URL: Boolean((process.env.APP_URL || '').trim()),
          GEMINI_API_KEY: Boolean(
            (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY || '')
              .trim()
              .replace(/^MY_GEMINI_API_KEY$/, '')
          ),
          STRIPE_SECRET_KEY: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
          RAZORPAY_KEY_ID: Boolean((process.env.RAZORPAY_KEY_ID || '').trim()),
          PAYPAL_CLIENT_ID: Boolean((process.env.PAYPAL_CLIENT_ID || '').trim()),
        },
        netlifyChecklist: checklist,
      },
    });
  };

  app.get('/api/health', handleHealthDiagnostics);
  app.get('/api/diagnostics', handleHealthDiagnostics);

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
