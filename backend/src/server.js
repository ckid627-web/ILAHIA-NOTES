import { app } from './app.js';
import { env } from './config/env.js';
import { ensureStorageDir } from './services/storage.js';

await ensureStorageDir();

app.listen(env.port, () => {
  console.log(`KTU Academic Hub API running on http://localhost:${env.port} (${env.nodeEnv})`);
});
