import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { initDatabase } from './server/database/db';
import publicRoutes from './server/routes/public';
import adminRoutes from './server/routes/admin';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Direct convenience aliases for cosmic background video and logo
  app.get('/bg.mp4', (_req, res) => {
    const filePath = path.resolve(
      process.cwd(),
      'public/assets/aistudio/bg_e138f949.mp4'
    );
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
      return;
    }
    res.status(404).end();
  });

  app.get('/mustech-logo.jpg', (_req, res) => {
    const filePath = path.resolve(
      process.cwd(),
      'public/assets/aistudio/logo_290e6002.jpeg'
    );
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
      return;
    }
    res.status(404).end();
  });

  app.use('/api', publicRoutes);
  app.use('/api/admin', adminRoutes);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MUSTECH 2026 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MUSTECH 2026 server:', err);
  process.exit(1);
});
