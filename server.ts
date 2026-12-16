import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { attachFinalErrorHandler, createApiApp } from './server/app.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startStandaloneServer() {
  const app = createApiApp({ attachErrorHandler: false });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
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
      res.sendFile(path.join(distPath, 'index.html'));
    });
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
