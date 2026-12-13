import { useCallback, useState } from 'react';
import { useAuth } from '../auth';
import { BookingDialog } from '../components/BookingDialog';
import { EventFilters, NO_FILTERS, toQuery } from '../components/EventFilters';
import { Ticket } from '../components/Ticket';
import { EmptyState, ErrorMessage, Loading } from '../components/ui';
import { formatPrice } from '../lib/format';
import { useDebounced, useNow, useResource } from '../lib/hooks';
import type { TicketedEvent } from '../types';

const availability = (seats: number) => {
  if (seats === 0) return 'No seats left';
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} left`;
};

export function EventsPage() {
  const { api } = useAuth();
  const now = useNow();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [booking, setBooking] = useState<TicketedEvent>();
  const query = useDebounced(JSON.stringify(toQuery(filters)));

  const load = useCallback(() => {
    const params: Record<string, string> = JSON.parse(query);
    return Object.keys(params).length ? api.searchEvents(params) : api.upcomingEvents();
  }, [api, query]);
  const { data: events, error, reload } = useResource(load);

  return (
    <>
      <h1 className="page-title">Upcoming events</h1>
      <EventFilters filters={filters} onChange={setFilters} />
      <ErrorMessage message={error} />

      {!events && !error && <Loading />}
      {events?.length === 0 && (
        <EmptyState title="No events match these filters">
          Try a wider date or price range.
        </EmptyState>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {events?.map((event) => {
          const started = new Date(event.startsAt).getTime() <= now;
          const soldOut = event.seatsAvailable === 0;
          const fewLeft = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
          return (
            <Ticket key={event.id} {...event} faded={started || soldOut}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-extrabold">
                    {formatPrice(event.ticketPrice)}
                  </p>
                  <p className={`text-sm ${fewLeft ? 'font-semibold text-danger' : 'text-ink/60'}`}>
                    {availability(event.seatsAvailable)}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary min-w-28"
                  disabled={started || soldOut}
                  onClick={() => setBooking(event)}
                >
                  {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
                </button>
              </div>
            </Ticket>
          );
        })}
      </div>

      {booking && (
        <BookingDialog event={booking} onClose={() => setBooking(undefined)} onBooked={reload} />
      )}
    </>
  );
}
