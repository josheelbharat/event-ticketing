import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth';
import { plural } from '../lib/format';
import { useSubmit } from '../lib/hooks';
import type { TicketedEvent } from '../types';
import { Dialog } from './Dialog';
import { useToast } from './Toast';
import { ErrorMessage, Field } from './ui';

export function AddSeatsDialog({
  event,
  onClose,
  onSaved,
}: {
  event: TicketedEvent;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const toast = useToast();
  const [value, setValue] = useState('');
  const { busy, error, submit } = useSubmit();

  const save = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    void submit(async () => {
      await api.addSeats(event.id, Number(value));
      toast(`Added ${plural(Number(value), 'seat')} to ${event.name}`);
      onSaved();
      onClose();
    });
  };

  return (
    <Dialog title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field
          label="Seats to add"
          type="number"
          min={1}
          step={1}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          hint={`${plural(event.seatsAvailable, 'seat')} available now`}
        />
        <ErrorMessage message={error} />
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          Add seats
        </button>
      </form>
    </Dialog>
  );
}
