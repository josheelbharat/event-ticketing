import { hasStarted, toMinorUnits, type Booking, type BookingRecord } from '../domain.js';
import { conflict, forbidden, notFound } from '../errors.js';
import type { BookingRepository } from '../repositories/bookings.js';
import type { EventRepository } from '../repositories/events.js';
import type { Transaction } from '../db.js';

interface BookingDependencies {
  bookings: BookingRepository;
  events: EventRepository;
  transaction: Transaction;
  clock: () => Date;
}

const soldOutMessage = (available: number) => {
  if (available === 0) return 'This event is sold out';
  return available === 1 ? 'Only 1 seat is available' : `Only ${available} seats are available`;
};

export function createBookingService({ bookings, events, transaction, clock }: BookingDependencies) {
  /** Adds the derived `cancellable` flag and drops the internal owner id. */
  const present = ({ userId: _owner, ...booking }: BookingRecord): Booking => ({
    ...booking,
    cancellable: booking.status === 'confirmed' && !hasStarted(booking.event.startsAt, clock()),
  });

  return {
    listForUser: (userId: number) => bookings.listByUser(userId).map(present),

    /** Seats and booking record change together or not at all. */
    book(userId: number, eventId: number, tickets: number): Booking {
      return transaction(() => {
        const event = events.findById(eventId);
        if (!event) throw notFound('Event not found');
        const now = clock();
        if (hasStarted(event.startsAt, now)) {
          throw conflict('EVENT_STARTED', 'This event has already started');
        }
        if (!events.reserveSeats(eventId, tickets)) {
          throw conflict('INSUFFICIENT_SEATS', soldOutMessage(event.seatsAvailable));
        }
        return present(
          bookings.create({
            userId,
            eventId,
            tickets,
            totalMinor: toMinorUnits(event.ticketPrice) * tickets,
            bookedAt: now,
          }),
        );
      });
    },

    cancel(userId: number, bookingId: number): Booking {
      return transaction(() => {
        const booking = bookings.findById(bookingId);
        if (!booking) throw notFound('Booking not found');
        if (booking.userId !== userId) {
          throw forbidden('You can only cancel your own bookings');
        }
        if (booking.status === 'cancelled') {
          throw conflict('ALREADY_CANCELLED', 'This booking is already cancelled');
        }
        if (hasStarted(booking.event.startsAt, clock())) {
          throw conflict('EVENT_STARTED', 'Bookings cannot be cancelled once the event has started');
        }
        bookings.markCancelled(bookingId);
        events.releaseSeats(booking.event.id, booking.tickets);
        return present({ ...booking, status: 'cancelled' });
      });
    },
  };
}

export type BookingService = ReturnType<typeof createBookingService>;
