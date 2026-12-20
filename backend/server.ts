import 'dotenv/config';
import express from 'express';
import { initSchema, seedInitialData } from './src/db.ts';
import { createApiRouter } from './src/routes.ts';

function getAllowedOrigins(): Set<string> {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';
  const list = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set(list);
}

async function startServer(): Promise<void> {
  initSchema();
  seedInitialData();

  const app = express();
  const port = Number(process.env.PORT || 4000);
  const allowedOrigins = getAllowedOrigins();

  app.set('trust proxy', 1);

  // Explicit origin CORS middleware (avoids permissive wildcard on authenticated APIs)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
      if (origin && !allowedOrigins.has(origin)) {
        res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
        return;
      }
      res.status(204).end();
      return;
    }

    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', createApiRouter());

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`CivicCraft Commons API server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start API server:', err);
  process.exit(1);
});
