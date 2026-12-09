import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { cfg, checkConfig } from './config.js';
import { authRouter } from './auth.js';
import { dataRouter } from './data.js';
import { pageRouter } from './pagedata.js';
import { pageApiRouter } from './pageapi.js';
import { translateRouter } from './translate.js';
import { worktimeRouter } from './worktime.js';
import { sourcesRouter } from './sources.js';
import { aiRouter } from './ai.js';

const problems = checkConfig();
if (problems.length) {
  console.error('Configuration problems:\n - ' + problems.join('\n - ') + '\nSee backend/.env.example');
  process.exit(1);
}

export const app = express();
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'script-src': ["'self'", 'https://accounts.google.com/gsi/client'],
      'frame-src': ["'self'", 'https://accounts.google.com/gsi/'],
      'connect-src': ["'self'", 'https://accounts.google.com/gsi/', 'https://raw.githubusercontent.com'],
      'style-src': ["'self'", "'unsafe-inline'", 'https://accounts.google.com/gsi/style'],
      'img-src': ["'self'", 'data:', 'https://*.googleusercontent.com']
    }
  },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }
}));
app.use(compression());
app.use(cookieParser());

if (cfg.corsOrigin) {
  app.use('/api', (req, res, next) => {
    res.set('Access-Control-Allow-Origin', cfg.corsOrigin);
    res.set('Access-Control-Allow-Credentials', 'true');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
}

app.use('/api/auth', rateLimit({ windowMs: 15 * 60000, limit: 60, standardHeaders: true, legacyHeaders: false }));
app.use('/api', (req, res, next) => (req.path === '/worktime' ? next() : express.json({ limit: '256kb' })(req, res, next)));
app.use('/api', authRouter, dataRouter, pageRouter, pageApiRouter, translateRouter, worktimeRouter, sourcesRouter, aiRouter);
app.get('/api/health', (req, res) => res.json({ ok: true, demo: cfg.demo }));
app.use('/api', (req, res) => res.status(404).json({ error: 'not found' }));

// Serve the built frontend (frontend/dist) when it exists
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', '..', 'frontend', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

if (process.env.NODE_ENV !== 'test') {
  app.listen(cfg.port, () => console.log('Bull Market Intelligence API on http://localhost:' + cfg.port + (cfg.demo ? '  (DEMO MODE - sample data)' : '')));
}
