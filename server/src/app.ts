import { join } from 'node:path';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { transactionOn, type Database } from './db.js';
import { authenticate, errorHandler, unknownRoute } from './http/middleware.js';
import { authRoutes } from './http/routes/auth.js';
import { bookingRoutes } from './http/routes/bookings.js';
import { eventRoutes } from './http/routes/events.js';
import { createBookingRepository } from './repositories/bookings.js';
import { createEventRepository } from './repositories/events.js';
import { createUserRepository } from './repositories/users.js';
import { createAuthService } from './services/auth.js';
import { createBookingService } from './services/bookings.js';
import { createEventService } from './services/events.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  /** Injected so tests can control "now" (past events, cancellation cut-off). */
  clock?: () => Date;
  /** bcrypt cost factor; lowered in tests for speed. */
  hashRounds?: number;
  /** Built frontend to serve alongside the API (production). */
  staticDir?: string;
}

/** Composition root: wires repositories, services and routes together. */
export function createApp({
  db,
  jwtSecret,
  clock = () => new Date(),
  hashRounds = 12,
  staticDir,
}: AppDependencies): Express {
  const auth = createAuthService(createUserRepository(db), { jwtSecret, hashRounds });
  const shared = {
    events: createEventRepository(db),
    bookings: createBookingRepository(db),
    transaction: transactionOn(db),
    clock,
  };
  const events = createEventService(shared);
  const bookings = createBookingService(shared);

  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '32kb' }));

  app.use('/api/auth', authRoutes(auth));
  const signedIn = authenticate(auth);
  app.use('/api/events', signedIn, eventRoutes(events, bookings));
  app.use('/api/bookings', signedIn, bookingRoutes(bookings));
  app.use('/api', unknownRoute);

  if (staticDir) {
    app.use(express.static(staticDir));
    // Client-side routes such as /bookings must load the single-page app.
    app.get('/{*path}', (_req, res) => res.sendFile(join(staticDir, 'index.html')));
  }

  app.use(errorHandler);

  return app;
}
