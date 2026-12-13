import { hasStarted, MAX_SEATS, type Event, type EventDetails, type EventFilters } from '../domain.js';
import { conflict, notFound, validationError } from '../errors.js';
import type { Transaction } from '../db.js';
import type { BookingRepository } from '../repositories/bookings.js';
import type { EventRepository } from '../repositories/events.js';

interface EventDependencies {
  events: EventRepository;
  bookings: BookingRepository;
  transaction: Transaction;
  clock: () => Date;
}

export function createEventService({ events, bookings, transaction, clock }: EventDependencies) {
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

    addSeats(id: number, seats: number): Event {
      return transaction(() => {
        if (getOrFail(id).seatsAvailable + seats > MAX_SEATS) {
          throw validationError(`seats: An event cannot exceed ${MAX_SEATS} seats`);
        }
        events.releaseSeats(id, seats);
        return getOrFail(id);
      });
    },

    /** Removing an event that has not happened yet also cancels its bookings. */
    remove(id: number): void {
      transaction(() => {
        const event = getOrFail(id);
        const now = clock();
        if (!hasStarted(event.startsAt, now)) bookings.cancelAllForEvent(id);
        events.softDelete(id, now);
      });
    },
  };
}

export type EventService = ReturnType<typeof createEventService>;
