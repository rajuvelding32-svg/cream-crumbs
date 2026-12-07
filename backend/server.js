import { createApp } from './src/app.js';
import { env } from './src/config/env.js';

const app = createApp();

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Cream & Crumbs running on http://localhost:${env.port}`);
  });
}

export default app;
