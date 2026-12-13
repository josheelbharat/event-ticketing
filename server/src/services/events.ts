import { hasStarted, type Event, type EventDetails, type EventFilters } from '../domain.js';
import { conflict, notFound, validationError } from '../errors.js';
import type { EventRepository } from '../repositories/events.js';

export function createEventService(events: EventRepository, clock: () => Date) {
  const getOrFail = (id: number): Event => {
    const event = events.findById(id);
    if (!event) throw notFound('Event not found');
    return event;
  };

  const assertCodeFree = (code: string, ignoreId?: number) => {
    if (events.codeInUse(code, ignoreId)) {
      throw conflict('DUPLICATE_EVENT_CODE', `An event with code ${code} already exists`);
    }
  };

  const assertInFuture = (startsAt: Date) => {
    if (hasStarted(startsAt, clock())) {
      throw validationError('startsAt: The event must be in the future', {
        startsAt: 'The event must be in the future',
      });
    }
  };

  return {
    listUpcoming: () => events.search({ startsAfter: clock() }),

    search({ includePast, ...filters }: EventFilters & { includePast?: boolean }) {
      return events.search({ ...filters, startsAfter: includePast ? undefined : clock() });
    },

    create(details: EventDetails): Event {
      assertInFuture(details.startsAt);
      assertCodeFree(details.code);
      return events.create(details);
    },

    update(id: number, changes: Partial<EventDetails>): Event {
      const current = getOrFail(id);
      const next = { ...current, ...changes };
      // Past events stay editable; only a *new* date has to be in the future.
      if (next.startsAt.getTime() !== current.startsAt.getTime()) assertInFuture(next.startsAt);
      assertCodeFree(next.code, id);
      return events.update(id, next);
    },

    remove(id: number): void {
      getOrFail(id);
      events.softDelete(id, clock());
    },
  };
}

export type EventService = ReturnType<typeof createEventService>;
