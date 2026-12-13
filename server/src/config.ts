import { randomBytes } from 'node:crypto';

export interface Config {
  port: number;
  dbFile: string;
  jwtSecret: string;
  adminEmail: string;
  /** Undefined in production unless set, so no well-known password ever ships. */
  adminPassword?: string;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const production = env.NODE_ENV === 'production';
  let jwtSecret = env.JWT_SECRET;

  if (production && (!jwtSecret || jwtSecret.length < 32)) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production');
  }
  // Development convenience: without a secret, sessions simply end on restart.
  jwtSecret ||= randomBytes(32).toString('hex');

  return {
    port: Number(env.PORT) || 4000,
    dbFile: env.DB_FILE || 'data/tickets.db',
    jwtSecret,
    adminEmail: env.ADMIN_EMAIL || 'admin@example.com',
    adminPassword: env.ADMIN_PASSWORD || (production ? undefined : 'Admin@12345'),
  };
}
