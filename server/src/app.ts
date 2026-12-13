import express, { Router, type Express } from 'express';
import helmet from 'helmet';
import type { Database } from './db.js';
import { authenticate, errorHandler, unknownRoute } from './http/middleware.js';
import { authRoutes } from './http/routes/auth.js';
import { createUserRepository } from './repositories/users.js';
import { createAuthService } from './services/auth.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  /** Injected so tests can control "now" (past events, cancellation cut-off). */
  clock?: () => Date;
  /** bcrypt cost factor; lowered in tests for speed. */
  hashRounds?: number;
}

/** Composition root: wires repositories, services and routes together. */
export function createApp({ db, jwtSecret, hashRounds = 12 }: AppDependencies): Express {
  const auth = createAuthService(createUserRepository(db), { jwtSecret, hashRounds });

  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '32kb' }));

  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', authenticate(auth), Router());
  app.use('/api', unknownRoute);
  app.use(errorHandler);

  return app;
}
