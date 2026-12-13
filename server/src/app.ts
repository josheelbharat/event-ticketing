import express, { type Express } from 'express';
import type { Database } from './db.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  /** Injected so tests can control "now" (past events, cancellation cut-off). */
  clock?: () => Date;
  /** bcrypt cost factor; lowered in tests for speed. */
  hashRounds?: number;
}

export function createApp(_deps: AppDependencies): Express {
  const app = express();
  return app;
}
