import { Router } from 'express';
import type { BookingService } from '../../services/bookings.js';
import { parseId } from '../validation.js';

export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get('/me', (_req, res) => {
    res.json({ bookings: bookings.listForUser(res.locals.user.id) });
  });

  router.post('/:id/cancel', (req, res) => {
    const id = parseId(req.params.id);
    res.json({ booking: bookings.cancel(res.locals.user.id, id) });
  });

  return router;
}
