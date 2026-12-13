import { useCallback, useState } from 'react';
import { useAuth } from '../auth';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { ConfirmDialog } from '../components/Dialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { useToast } from '../components/Toast';
import { EmptyState, ErrorMessage, Loading } from '../components/ui';
import { formatDateTime, formatPrice } from '../lib/format';
import { useResource, useSubmit } from '../lib/hooks';
import type { TicketedEvent } from '../types';

type Action =
  | { kind: 'create' }
  | { kind: 'edit' | 'seats' | 'delete'; event: TicketedEvent };

export function AdminPage() {
  const { api } = useAuth();
  const load = useCallback(() => api.searchEvents({ includePast: 'true' }), [api]);
  const { data: events, error, reload } = useResource(load);
  const [action, setAction] = useState<Action>();
  const close = () => setAction(undefined);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Manage events</h1>
        <button type="button" className="btn-primary" onClick={() => setAction({ kind: 'create' })}>
          Add event
        </button>
      </div>
      <ErrorMessage message={error} />
      {!events && !error && <Loading />}
      {events?.length === 0 && (
        <EmptyState title="No events yet">Add your first event to start selling.</EmptyState>
      )}

      {!!events?.length && (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Starts</th>
                <th>Price</th>
                <th>Seats</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>
                    <span className="block font-semibold">{event.name}</span>
                    <span className="text-sm text-ink/60">
                      {event.code} at {event.venue}
                    </span>
                  </td>
                  <td data-label="Starts">{formatDateTime(event.startsAt)}</td>
                  <td data-label="Price">{formatPrice(event.ticketPrice)}</td>
                  <td data-label="Seats">{event.seatsAvailable}</td>
                  <td>
                    <div className="flex gap-1 md:justify-end">
                      <button type="button" className="btn-quiet" onClick={() => setAction({ kind: 'edit', event })}>
                        Edit
                      </button>
                      <button type="button" className="btn-quiet" onClick={() => setAction({ kind: 'seats', event })}>
                        Add seats
                      </button>
                      <button type="button" className="btn-quiet text-danger" onClick={() => setAction({ kind: 'delete', event })}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {action?.kind === 'create' && <EventFormDialog onClose={close} onSaved={reload} />}
      {action?.kind === 'edit' && (
        <EventFormDialog event={action.event} onClose={close} onSaved={reload} />
      )}
      {action?.kind === 'seats' && (
        <AddSeatsDialog event={action.event} onClose={close} onSaved={reload} />
      )}
      {action?.kind === 'delete' && (
        <DeleteEvent event={action.event} onClose={close} onDone={reload} />
      )}
    </>
  );
}

function DeleteEvent({
  event,
  onClose,
  onDone,
}: {
  event: TicketedEvent;
  onClose: () => void;
  onDone: () => void;
}) {
  const { api } = useAuth();
  const toast = useToast();
  const { busy, error, submit } = useSubmit();

  const confirm = () =>
    submit(async () => {
      await api.deleteEvent(event.id);
      toast(`Deleted ${event.name}`);
      onDone();
      onClose();
    });

  return (
    <ConfirmDialog
      title={`Delete ${event.name}?`}
      message="Bookings for an event that has not started yet will be cancelled. This cannot be undone."
      confirmLabel="Delete event"
      busy={busy}
      error={error}
      onConfirm={confirm}
      onClose={onClose}
    />
  );
}
