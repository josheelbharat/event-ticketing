import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth';
import { toLocalInput } from '../lib/format';
import { useSubmit } from '../lib/hooks';
import { CATEGORIES, type EventInput, type TicketedEvent } from '../types';
import { Dialog } from './Dialog';
import { useToast } from './Toast';
import { ErrorMessage, Field, Select } from './ui';

const toForm = (event?: TicketedEvent) => ({
  code: event?.code ?? '',
  name: event?.name ?? '',
  venue: event?.venue ?? '',
  category: event?.category ?? '',
  startsAt: event ? toLocalInput(event.startsAt) : '',
  ticketPrice: event ? String(event.ticketPrice) : '',
  seatsAvailable: event ? String(event.seatsAvailable) : '',
});

type FormValues = ReturnType<typeof toForm>;

const toInput = (values: FormValues): EventInput => ({
  code: values.code,
  name: values.name,
  venue: values.venue,
  category: values.category as EventInput['category'],
  startsAt: new Date(values.startsAt).toISOString(),
  ticketPrice: Number(values.ticketPrice),
  seatsAvailable: Number(values.seatsAvailable),
});

/**
 * Only edited fields are sent, so saving an edit never overwrites the seat
 * count with a stale number while other people are booking.
 */
function changedFields(before: FormValues, after: FormValues): Partial<EventInput> {
  const input = toInput(after);
  return Object.fromEntries(
    (Object.keys(after) as (keyof FormValues)[])
      .filter((key) => after[key] !== before[key])
      .map((key) => [key, input[key]]),
  );
}

export function EventFormDialog({
  event,
  onClose,
  onSaved,
}: {
  /** Omit to create a new event. */
  event?: TicketedEvent;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const toast = useToast();
  const [initial] = useState(() => toForm(event));
  const [values, setValues] = useState(initial);
  const { busy, error, submit } = useSubmit();

  const bind = (key: keyof FormValues) => ({
    name: key,
    required: true,
    value: values[key],
    onChange: (e: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [key]: e.target.value })),
  });

  const save = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    void submit(async () => {
      if (!event) {
        await api.createEvent(toInput(values));
      } else {
        const changes = changedFields(initial, values);
        if (Object.keys(changes).length === 0) return onClose();
        await api.updateEvent(event.id, changes);
      }
      toast(event ? `Saved ${values.name}` : `Added ${values.name}`);
      onSaved();
      onClose();
    });
  };

  return (
    <Dialog title={event ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Event code" maxLength={20} {...bind('code')} />
          <Field label="Name" maxLength={120} {...bind('name')} />
          <Field label="Venue" maxLength={120} {...bind('venue')} />
          <Select label="Category" {...bind('category')}>
            <option value="" disabled>
              Choose one
            </option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
          <Field label="Date and time" type="datetime-local" {...bind('startsAt')} />
          <Field label="Ticket price (₹)" type="number" min={0} step="0.01" {...bind('ticketPrice')} />
          {!event && <Field label="Seats" type="number" min={0} step={1} {...bind('seatsAvailable')} />}
        </div>
        <ErrorMessage message={error} />
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {event ? 'Save changes' : 'Save event'}
        </button>
      </form>
    </Dialog>
  );
}
