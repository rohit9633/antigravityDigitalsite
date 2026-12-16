import { CONFIG } from './config.js';
import { createApp } from './app.js';

const app = createApp();

app.listen(CONFIG.port, () => {
  console.log(`Framekit API server listening on http://localhost:${CONFIG.port}`);
});
