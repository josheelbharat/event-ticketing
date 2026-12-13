# Stubbook: Event Ticket Booking System

A full-stack ticket booking application. Visitors register, browse and search upcoming
events, book tickets and cancel them. Administrators create, edit and delete events and
add seats.

| Layer    | Technology                                                  |
| -------- | ----------------------------------------------------------- |
| API      | Node.js, TypeScript, Express 5, Zod, JWT, bcrypt            |
| Database | SQLite (file-based, via `better-sqlite3`)                   |
| Frontend | React 19, React Router, Tailwind CSS 4, Vite                |
| Tests    | Vitest, Supertest, Testing Library                          |

## Run it locally

You need **Node.js 22.12 or newer** (the current LTS is a good choice) and Git.
No database server is required.

```bash
npm install      # installs server and client
npm run seed     # creates the database, an admin account and sample events
npm run dev      # API on :4000, web app on http://localhost:5173
```

Open <http://localhost:5173>. Register a normal account, or sign in as the administrator:

| Email               | Password      |
| ------------------- | ------------- |
| `admin@example.com` | `Admin@12345` |

These are development defaults. To change them, or any other setting, copy
`server/.env.example` to `server/.env`.

To run only one side, use `npm run dev -w server` or `npm run dev -w client`.

### Production build

```bash
npm run build
npm start        # serves the API and the built web app on http://localhost:4000
```

With `NODE_ENV=production`, `JWT_SECRET` (32+ characters) is mandatory and no default
admin password is used; set `ADMIN_PASSWORD` before seeding.

### Tests

```bash
npm test               # all tests
npm run test:coverage  # with coverage
npm run typecheck
```

The latest results are in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Screenshots

### Events
![Upcoming events](docs/screenshots/events.png)

### Search and filter
![Filtered events](docs/screenshots/search.png)

### Booking
![Booking dialog](docs/screenshots/booking.png)

### My bookings
![My bookings](docs/screenshots/my-bookings.png)

### Administration
![Manage events](docs/screenshots/admin.png)
![Duplicate event code rejected](docs/screenshots/admin-duplicate-code.png)

### Registration
![Registration](docs/screenshots/register.png)

### On a phone
<p>
  <img src="docs/screenshots/mobile-events.png" width="300" alt="Events on a phone">
  <img src="docs/screenshots/mobile-admin.png" width="300" alt="Administration on a phone">
</p>

## API

All routes except registration and login need `Authorization: Bearer <token>`.

| Method | Path                        | Access | Body or query                                    |
| ------ | --------------------------- | ------ | ------------------------------------------------ |
| POST   | `/api/auth/register`        | Public | `name`, `email`, `password`                      |
| POST   | `/api/auth/login`           | Public | `email`, `password`                              |
| GET    | `/api/events`               | User   | Upcoming events                                  |
| GET    | `/api/events/search`        | User   | `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`, `includePast` |
| POST   | `/api/events`               | Admin  | `code`, `name`, `venue`, `category`, `startsAt`, `ticketPrice`, `seatsAvailable` |
| PUT    | `/api/events/:id`           | Admin  | Any subset of the fields above                   |
| DELETE | `/api/events/:id`           | Admin  |                                                  |
| POST   | `/api/events/:id/book`      | User   | `{ "tickets": 2 }`                               |
| POST   | `/api/events/:id/add-seats` | Admin  | `{ "seats": 50 }`                                |
| GET    | `/api/bookings/me`          | User   | Own bookings, newest first                       |
| POST   | `/api/bookings/:id/cancel`  | Owner  |                                                  |

Errors share one shape, `{ "error": { "code", "message", "details" } }`, with status 400
(invalid input), 401, 403, 404 or 409 (conflicts such as a duplicate code, too few seats,
a started event or a repeated cancellation).

## Design

```
server/src
  http/          routes, authentication middleware, input validation, error handling
  services/      business rules
  repositories/  SQL
  app.ts         composition root
client/src
  pages/  components/  lib/  api.ts  auth.tsx
```

Each layer depends only on the one below it. The database, clock and secret are passed
into `createApp`, so tests run against an isolated database and can move time forward.

### Decisions worth knowing

- **No overselling.** Booking runs in a transaction and takes seats with a conditional
  `UPDATE ... WHERE seats_available >= n`, so the check and the write cannot be separated.
- **Money is stored as integer paise**, avoiding floating-point drift in totals.
- **Price is captured at booking time**; later price changes do not alter past bookings.
- **Deleting an event is a soft delete.** Booking history survives, bookings for an event
  that has not started are cancelled, and the event code becomes available again.
- **Event codes are unique ignoring case**, enforced both in the service (clear message)
  and by a database index.
- **Admins cannot self-register.** The admin account is created by the seed script.
- **Editing sends only changed fields**, so saving an edit cannot overwrite the seat count
  while other people are booking.

### Known limitations

No payments, email, refresh tokens, login rate limiting or pagination. The token is kept
in `localStorage`; an HTTP-only cookie would be the hardening step for a public deployment.

## Development approach

Features were built test first. In `git log`, each `test: ... (red)` commit adds failing
tests and the following `feat: ... (green)` commit makes them pass.

## My AI Usage

### Tools

**Claude** (model Claude Sonnet 5.5, by Anthropic), used as a coding agent that could
read the brief, write files, run commands and drive a browser.

### How I used it

I gave the assistant the assessment brief and asked it to build the project. It:

- chose the stack and structure;
- wrote the failing tests and then the implementation for the API and the UI;
- designed the interface and wrote the sample data;
- ran the tests, checked the app end to end in a browser and took the screenshots;
- wrote this README apart from my reflection below.

Commits made with the assistant carry a `Co-Authored-By` trailer. The chat history is in
[`prompts/`](prompts/).

### Reflection

> _To be written by me._
