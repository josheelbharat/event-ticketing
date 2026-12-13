import { Router } from 'express';
import type { EventService } from '../../services/events.js';
import { requireAdmin } from '../middleware.js';
import { eventSchema, eventUpdateSchema, parse, parseId, searchSchema } from '../validation.js';

/** Mounted behind `authenticate`, so every route here already has a user. */
export function eventRoutes(events: EventService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ events: events.listUpcoming() });
  });

  router.get('/search', (req, res) => {
    res.json({ events: events.search(parse(searchSchema, req.query)) });
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json({ event: events.create(parse(eventSchema, req.body)) });
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const id = parseId(req.params.id);
    res.json({ event: events.update(id, parse(eventUpdateSchema, req.body)) });
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.remove(parseId(req.params.id));
    res.status(204).end();
  });

  return router;
}
