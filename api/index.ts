import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app.js';

// Vercel Serverless Function entrypoint for all /api/* routes.
// Never call app.listen() here; Vercel invokes the exported handler directly.
const app = createApiApp({ attachErrorHandler: true });

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const rawUrl = req.url || '/';

  // When vercel.json rewrites /api/:path* -> /api/index?__path=:path*,
  // restore req.url back to /api/<path> while preserving all original query parameters.
  if (rawUrl === '/api/index' || rawUrl.startsWith('/api/index?') || rawUrl.startsWith('/api/index/')) {
    try {
      const parsed = new URL(rawUrl, 'http://localhost');
      const rewrittenPath = parsed.searchParams.get('__path');
      if (rewrittenPath !== null) {
        parsed.searchParams.delete('__path');
        const cleanPath = rewrittenPath.replace(/^\/+/, '');
        const remainingQuery = parsed.searchParams.toString();
        req.url = `/api${cleanPath ? `/${cleanPath}` : ''}${remainingQuery ? `?${remainingQuery}` : ''}`;
      }
    } catch {
      // Fall through with original req.url
    }
  }

  // Keep the serverless invocation alive until Express finishes awaiting async DB/AI work and sends the response.
  return new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);
    try {
      app(req as any, res as any);
    } catch (err) {
      console.error('[AgriSmart AI] Unhandled serverless error:', err instanceof Error ? err.message : String(err));
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'An unexpected server error occurred.' }));
      }
      done();
    }
  });
}
