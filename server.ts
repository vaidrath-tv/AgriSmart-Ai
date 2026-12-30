import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { attachFinalErrorHandler, createApiApp } from './server/app.ts';
import { initDb } from './server/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startStandaloneServer() {
  const app = createApiApp({ attachErrorHandler: false });
  void initDb();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      app.use(
        express.static(distPath, {
          maxAge: '1h',
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('index.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexPath);
      });
    } else {
      // Backend-only deployment (e.g. Render Web Service built with `npm install`)
      app.get('/', (_req, res) => {
        res.json({
          ok: true,
          service: 'AgriSmart AI API',
          health: '/api/health',
          dbHealth: '/api/db-health',
        });
      });
    }
  }

  attachFinalErrorHandler(app);

  const PORT = Number(process.env.PORT) || 3000;
  const HOST = process.env.HOST || '0.0.0.0';
  app.listen(PORT, HOST, () => {
    console.log(
      `[AgriSmart AI] Server listening on http://${HOST}:${PORT} (${IS_PROD ? 'production' : 'development'})`
    );
  });
}

startStandaloneServer().catch((err) => {
  console.error('[AgriSmart AI] Fatal server startup error:', err?.message || err);
  process.exit(1);
});
