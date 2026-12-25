import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, PUBLIC_MEDIA_DIR, ROOT_DIR } from './config.js';
import { ensureSeedData } from './db/seed.js';
import { getDoc } from './db/sqlite.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { paymentsRouter } from './routes/payments.js';
import { publicRouter } from './routes/public.js';
import { themesRouter } from './routes/themes.js';

export function createApp() {
  ensureSeedData();
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const allowed = new Set<string>([
          CONFIG.frontendUrl,
          'http://localhost:5173',
          'http://127.0.0.1:5173',
          'http://localhost:4000'
        ]);
        const settings = getDoc<Record<string, any>>('websiteSettings', 'general');
        const dom = settings?.domainSettings || {};
        for (const raw of [dom.corsOrigin, dom.appUrl, dom.frontendUrl, dom.websiteUrl]) {
          if (typeof raw === 'string' && raw.trim()) {
            for (const part of raw.split(',')) {
              const cleaned = part.trim().replace(/\/+$/, '');
              if (cleaned) allowed.add(cleaned);
            }
          }
        }
        const normalizedOrigin = origin.replace(/\/+$/, '');
        if (allowed.has(normalizedOrigin) || allowed.has('*')) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true
    })
  );
  app.use(cookieParser());

  // Webhooks need raw body; mount paymentsRouter before global json parser ONLY for webhooks or parse json for rest
  app.use((req, res, next) => {
    if (req.originalUrl.startsWith('/api/payments/webhooks/')) {
      next();
    } else {
      express.json({ limit: '10mb' })(req, res, next);
    }
  });

  // Public media static serving (NEVER serves private-products!)
  app.use('/media', express.static(PUBLIC_MEDIA_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'framekit-api', version: '2.0.0' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/admin/themes', themesRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/payments', paymentsRouter);

  // Serve built frontend in production if present (supports tsx dev and compiled backend/dist)
  const distDir =
    [
      path.resolve(ROOT_DIR, 'frontend', 'dist'),
      path.resolve(ROOT_DIR, '..', 'frontend', 'dist'),
      path.resolve(ROOT_DIR, '..', '..', 'frontend', 'dist')
    ].find((candidate) => fs.existsSync(path.join(candidate, 'index.html'))) || '';
  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/media/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}
