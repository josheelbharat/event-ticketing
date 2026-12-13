import { useId, type ReactNode } from 'react';
import { formatDay, formatMonth, formatTime, formatWeekday } from '../lib/format';
import type { Category } from '../types';

// Each category prints on its own colour of ticket stock.
const STOCK: Record<Category, string> = {
  concert: 'bg-[#b4175a] text-white',
  conference: 'bg-[#2433c9] text-white',
  sports: 'bg-[#0d6e4c] text-white',
  theatre: 'bg-[#6d2a86] text-white',
  festival: 'bg-[#f5b112] text-ink',
  workshop: 'bg-[#006874] text-white',
  other: 'bg-[#454c6b] text-white',
};

interface TicketProps {
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  /** Greys out the stub for tickets that can no longer be used or bought. */
  faded?: boolean;
  children: ReactNode;
}

/** A printed admission ticket: dated stub, perforation, then the details. */
export function Ticket({ name, venue, category, startsAt, faded, children }: TicketProps) {
  const titleId = useId();
  return (
    <article aria-labelledby={titleId} className="ticket">
      <div className={`ticket-stub ${STOCK[category]} ${faded ? 'saturate-[0.15] opacity-70' : ''}`}>
        <time dateTime={startsAt} className="flex flex-col items-center leading-none">
          <span className="text-sm font-medium">{formatWeekday(startsAt)}</span>
          <span className="font-display text-5xl font-extrabold tracking-tight">
            {formatDay(startsAt)}
          </span>
          <span className="text-base font-semibold">{formatMonth(startsAt)}</span>
          <span className="mt-3 text-sm">{formatTime(startsAt)}</span>
        </time>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <p className="text-sm font-medium text-ink/60 capitalize">{category}</p>
        <h2 id={titleId} className="font-display text-xl font-bold leading-tight break-words">
          {name}
        </h2>
        <p className="mt-1 text-ink/70 break-words">{venue}</p>
        <div className="mt-auto pt-4">{children}</div>
      </div>
    </article>
  );
}
