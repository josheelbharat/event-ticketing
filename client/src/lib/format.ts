const rupees = (digits: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const whole = rupees(0);
const exact = rupees(2);

export const formatPrice = (amount: number) =>
  (Number.isInteger(amount) ? whole : exact).format(amount);

const part = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', options).format(new Date(iso));

export const formatDay = (iso: string) => part(iso, { day: 'numeric' });
export const formatMonth = (iso: string) => part(iso, { month: 'short' });
export const formatWeekday = (iso: string) => part(iso, { weekday: 'short' });
export const formatTime = (iso: string) => part(iso, { hour: 'numeric', minute: '2-digit' });
export const formatDateTime = (iso: string) =>
  part(iso, { dateStyle: 'medium', timeStyle: 'short' });

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** `<input type="datetime-local">` wants local time without a zone. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
