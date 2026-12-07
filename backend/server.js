import { createApp } from './src/app.js';
import { env } from './src/config/env.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`Cream & Crumbs API listening on http://localhost:${env.port}`);
});
