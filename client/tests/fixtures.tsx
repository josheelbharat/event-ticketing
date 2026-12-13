import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

export const rock = {
  id: 1,
  code: 'ROCK-01',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: inDays(10),
  ticketPrice: 499.5,
  seatsAvailable: 5,
};
export const soldOut = { ...rock, id: 2, code: 'PLAY-01', name: 'Full House', seatsAvailable: 0 };
export const started = { ...rock, id: 3, code: 'OLD-01', name: 'Yesterday Show', startsAt: inDays(-1) };

export const member = { id: 7, name: 'Asha Rao', email: 'asha@example.com', role: 'user' };
export const admin = { id: 1, name: 'Box Office', email: 'admin@example.com', role: 'admin' };

export function signIn(user: typeof member) {
  localStorage.setItem('stubbook.session', JSON.stringify({ token: 'token-123', user }));
}

export function renderApp(path = '/') {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}
