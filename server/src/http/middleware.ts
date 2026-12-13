import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, forbidden, notFound, unauthorized } from '../errors.js';
import type { User } from '../repositories/users.js';
import type { AuthService } from '../services/auth.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      user: User;
    }
  }
}

/** Requires `Authorization: Bearer <token>` and exposes the user as `res.locals.user`. */
export function authenticate(auth: AuthService): RequestHandler {
  return (req, res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw unauthorized();
    res.locals.user = auth.authenticate(token);
    next();
  };
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== 'admin') throw forbidden('Administrator access required');
  next();
};

export const unknownRoute: RequestHandler = (req) => {
  throw notFound(`No route for ${req.method} ${req.originalUrl}`);
};

/** Single place where errors become responses: `{ error: { code, message, details? } }`. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    const { status, code, message, details } = err;
    res.status(status).json({ error: { code, message, details } });
    return;
  }
  // body-parser errors (malformed JSON, payload too large) carry a 4xx status.
  if (typeof err?.status === 'number' && err.status < 500) {
    res.status(err.status).json({ error: { code: 'BAD_REQUEST', message: 'Invalid request body' } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
};
