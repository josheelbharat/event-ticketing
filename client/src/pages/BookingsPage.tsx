import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth';
import { ConfirmDialog } from '../components/Dialog';
import { Ticket } from '../components/Ticket';
import { useToast } from '../components/Toast';
import { EmptyState, ErrorMessage, Loading } from '../components/ui';
import { formatDateTime, formatPrice, plural } from '../lib/format';
import { useResource, useSubmit } from '../lib/hooks';
import type { Booking } from '../types';

export function BookingsPage() {
  const { api } = useAuth();
  const load = useCallback(() => api.myBookings(), [api]);
  const { data: bookings, error, reload } = useResource(load);
  const [cancelling, setCancelling] = useState<Booking>();

  return (
    <>
      <h1 className="page-title">My bookings</h1>
      <ErrorMessage message={error} />
      {!bookings && !error && <Loading />}
      {bookings?.length === 0 && (
        <EmptyState title="You have no bookings yet">
          <Link to="/" className="link">
            Browse events
          </Link>
        </EmptyState>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {bookings?.map((booking) => {
          const cancelled = booking.status === 'cancelled';
          return (
            <Ticket key={booking.id} {...booking.event} faded={cancelled}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-extrabold">
                    {plural(booking.tickets, 'ticket')}, {formatPrice(booking.totalPrice)}
                  </p>
                  <p className="text-sm text-ink/60">Booked {formatDateTime(booking.bookedAt)}</p>
                </div>
                {booking.cancellable ? (
                  <button type="button" className="btn-secondary" onClick={() => setCancelling(booking)}>
                    Cancel booking
                  </button>
                ) : (
                  <span className={cancelled ? 'stamp' : 'text-sm font-medium text-ink/60'}>
                    {cancelled ? 'Cancelled' : 'Event has started'}
                  </span>
                )}
              </div>
            </Ticket>
          );
        })}
      </div>

      {cancelling && (
        <CancelBooking
          booking={cancelling}
          onClose={() => setCancelling(undefined)}
          onDone={reload}
        />
      )}
    </>
  );
}

function CancelBooking({
  booking,
  onClose,
  onDone,
}: {
  booking: Booking;
  onClose: () => void;
  onDone: () => void;
}) {
  const { api } = useAuth();
  const toast = useToast();
  const { busy, error, submit } = useSubmit();

  const confirm = () =>
    submit(async () => {
      await api.cancelBooking(booking.id);
      toast('Booking cancelled');
      onDone();
      onClose();
    });

  return (
    <ConfirmDialog
      title="Cancel this booking?"
      message={`Your ${plural(booking.tickets, 'ticket')} for ${booking.event.name} will be released to others.`}
      confirmLabel="Yes, cancel"
      busy={busy}
      error={error}
      onConfirm={confirm}
      onClose={onClose}
    />
  );
}
