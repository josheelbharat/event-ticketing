import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { seedDatabase } from './seeding.js';

const config = loadConfig(process.env);
const db = openDatabase(config.dbFile);
await seedDatabase(db, config);
db.close();

console.log(`Database ready at ${config.dbFile}`);
if (config.adminPassword) console.log(`Admin account: ${config.adminEmail}`);
