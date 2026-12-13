import { useId, useState, type FormEvent } from 'react';
import { useAuth } from '../auth';
import { formatDateTime, formatPrice, plural } from '../lib/format';
import { useSubmit } from '../lib/hooks';
import type { TicketedEvent } from '../types';
import { Dialog } from './Dialog';
import { useToast } from './Toast';
import { ErrorMessage } from './ui';

export function BookingDialog({
  event,
  onClose,
  onBooked,
}: {
  event: TicketedEvent;
  onClose: () => void;
  onBooked: () => void;
}) {
  const { api } = useAuth();
  const toast = useToast();
  const id = useId();
  const [value, setValue] = useState('1');
  const { busy, error, submit } = useSubmit();

  const max = event.seatsAvailable;
  const tickets = Number(value);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max;
  const step = (by: number) => setValue(String(Math.min(max, Math.max(1, (tickets || 0) + by))));

  const confirm = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    if (!valid) return;
    void submit(async () => {
      try {
        await api.book(event.id, tickets);
      } catch (failure) {
        onBooked(); // the seat count we showed may be out of date
        throw failure;
      }
      toast(`Booked ${plural(tickets, 'ticket')} for ${event.name}`);
      onBooked();
      onClose();
    });
  };

  return (
    <Dialog title={event.name} onClose={onClose}>
      <p className="-mt-3 mb-5 text-ink/70">
        {formatDateTime(event.startsAt)} at {event.venue}
      </p>
      <form onSubmit={confirm} noValidate className="space-y-5">
        <div>
          <label htmlFor={id} className="label">
            Number of tickets
          </label>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-step" aria-label="Fewer tickets" onClick={() => step(-1)}>
              −
            </button>
            <input
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="input w-24 text-center text-lg font-semibold"
              aria-invalid={!valid}
              aria-describedby={`${id}-hint`}
            />
            <button type="button" className="btn-step" aria-label="More tickets" onClick={() => step(1)}>
              +
            </button>
          </div>
          <p id={`${id}-hint`} className={`mt-2 text-sm ${valid ? 'text-ink/60' : 'text-danger'}`}>
            {max === 1 ? 'Only 1 seat is left' : `Choose between 1 and ${max} tickets`}
          </p>
        </div>
        <div className="flex items-baseline justify-between border-t-2 border-dashed border-ink/15 pt-4">
          <span className="text-ink/70">Total at {formatPrice(event.ticketPrice)} each</span>
          <span className="font-display text-2xl font-extrabold">
            {valid ? formatPrice(Math.round(event.ticketPrice * 100 * tickets) / 100) : '–'}
          </span>
        </div>
        <ErrorMessage message={error} />
        <button type="submit" className="btn-primary w-full" disabled={!valid || busy}>
          {valid ? `Book ${plural(tickets, 'ticket')}` : 'Book tickets'}
        </button>
      </form>
    </Dialog>
  );
}
