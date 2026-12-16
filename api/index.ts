import { createApiApp } from '../server/app.ts';

// Vercel Serverless Function entrypoint for all /api/* routes.
// Never call app.listen() here; Vercel invokes the exported Express handler directly.
const app = createApiApp({ attachErrorHandler: true });

export default app;
