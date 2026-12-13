import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';

const config = loadConfig(process.env);
const clientBuild = fileURLToPath(new URL('../../client/dist', import.meta.url));

createApp({
  db: openDatabase(config.dbFile),
  jwtSecret: config.jwtSecret,
  staticDir: existsSync(clientBuild) ? clientBuild : undefined,
}).listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
