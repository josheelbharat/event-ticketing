# Stubbook – Event Ticket Booking System

Stubbook is a full-stack event ticket booking application that allows users to explore upcoming events, search and filter events, book tickets, and manage their bookings. It also provides an administrative interface for managing events, updating seat availability, and maintaining event information.

The project focuses on implementing practical full-stack development concepts, including REST API development, authentication, database management, input validation, transaction handling, and automated testing.

## Tech Stack

| Layer | Technologies |
|---|---|
| Backend | Node.js, TypeScript, Express 5 |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Database | SQLite, better-sqlite3 |
| Frontend | React 19, React Router |
| Styling | Tailwind CSS 4 |
| Build Tool | Vite |
| Testing | Vitest, Supertest, Testing Library |

## Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js 22.12 or newer
- npm
- Git

No separate database server is required because the application uses SQLite.

### Installation

Clone the repository and navigate to the project directory:

```bash
git clone <repository-url>
cd stubbook
```

Install dependencies:

```bash
npm install
```

Initialize the database and create the sample data:

```bash
npm run seed
```

Start the development servers:

```bash
npm run dev
```

The application will be available at:

**Frontend:** http://localhost:5173  
**Backend API:** http://localhost:4000

### Default Administrator Account

You can register a normal user account or use the following development administrator credentials:

| Field | Value |
|---|---|
| Email | `admin@example.com` |
| Password | `Admin@12345` |

These are development credentials. To customize the application settings, copy `server/.env.example` to `server/.env` and update the required environment variables.

### Running Individual Applications

To start only the backend:

```bash
npm run dev -w server
```

To start only the frontend:

```bash
npm run dev -w client
```

## Production Build

Build the frontend and backend:

```bash
npm run build
```

Start the production application:

```bash
npm start
```

The production application serves the API and built frontend on:

http://localhost:4000

For production environments:

- Set `NODE_ENV=production`.
- Configure a secure `JWT_SECRET` of at least 32 characters.
- Set `ADMIN_PASSWORD` before running the seed script.

## Testing

Automated tests are included to verify application functionality and important business rules.

Run the complete test suite:

```bash
npm test
```

Generate a test coverage report:

```bash
npm run test:coverage
```

Run TypeScript type checking:

```bash
npm run typecheck
```

For detailed test results, refer to [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Application Screenshots

### Events

![Upcoming events](docs/screenshots/events.png)

### Search and Filters

![Filtered events](docs/screenshots/search.png)

### Ticket Booking

![Booking dialog](docs/screenshots/booking.png)

### My Bookings

![My bookings](docs/screenshots/my-bookings.png)

### Administration

![Manage events](docs/screenshots/admin.png)

![Duplicate event code rejected](docs/screenshots/admin-duplicate-code.png)

### User Registration

![Registration](docs/screenshots/register.png)

### Mobile Responsiveness

The application also supports mobile screen sizes.

<p>
  <img src="docs/screenshots/mobile-events.png" width="300" alt="Events on a phone">
  <img src="docs/screenshots/mobile-admin.png" width="300" alt="Administration on a phone">
</p>

## API Documentation

All API endpoints require a valid JWT access token in the `Authorization: Bearer <token>` header, except registration and login.

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Authenticate a user |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/events` | User | Retrieve upcoming events |
| GET | `/api/events/search` | User | Search and filter events |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update event information |
| DELETE | `/api/events/:id` | Admin | Delete an event |

Event search supports the following parameters:

`name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`, `includePast`.

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/events/:id/book` | User | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Increase available seats |
| GET | `/api/bookings/me` | User | Retrieve personal bookings |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking |

Example booking request:

```json
{
  "tickets": 2
}
```

Example seat addition request:

```json
{
  "seats": 50
}
```

### Error Handling

API errors follow a consistent response structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": {}
  }
}
```

The API uses appropriate HTTP status codes, including:

- `400` – Invalid input
- `401` – Authentication required
- `403` – Insufficient permissions
- `404` – Resource not found
- `409` – Resource conflict

## Project Architecture

The project follows a layered architecture to keep responsibilities separated and make the codebase easier to maintain.

```text
server/
  src/
    http/           # Routes, middleware and validation
    services/       # Application logic and business rules
    repositories/   # Database queries
    app.ts          # Application configuration

client/
  src/
    pages/          # Application pages
    components/     # Reusable UI components
    lib/            # Shared utilities
    api.ts           # API communication
    auth.tsx         # Authentication context
```

### Architectural Approach

- HTTP routes handle incoming requests and responses.
- Service modules contain application logic and business rules.
- Repository modules handle database operations.
- The frontend communicates with the backend through API endpoints.
- Database connections, application configuration, and other dependencies are passed into `createApp`, making the backend easier to test independently.

## Important Implementation Details

### 1. Transaction-Based Ticket Booking

Ticket booking uses database transactions and conditional updates to prevent users from booking more seats than are available.

The database update checks seat availability before reducing the available count:

```sql
UPDATE events
SET seats_available = seats_available - ?
WHERE id = ?
AND seats_available >= ?
```

### 2. Accurate Price Calculations

Ticket prices are stored as integer paise rather than floating-point values. This avoids precision issues during price calculations.

### 3. Booking Price History

The ticket price is captured when a booking is created. If an administrator changes an event's price later, existing bookings retain their original price.

### 4. Event Deletion

Events use soft deletion rather than immediate permanent removal. This preserves booking history while allowing the event code to be reused.

Bookings for events that have not started are cancelled as part of the deletion process.

### 5. Unique Event Codes

Event codes are case-insensitive and must be unique. Validation is performed at both the application and database levels.

### 6. Administrator Access

Administrator accounts are created through the database seed process. Normal users cannot register themselves as administrators.

### 7. Partial Event Updates

Event updates support individual field changes rather than requiring the entire event object. This helps prevent unrelated information, such as available seat counts, from being overwritten during updates.

## Current Limitations

The current implementation does not include:

- Online payment integration.
- Email notifications.
- Refresh token support.
- Login rate limiting.
- Pagination.

JWT tokens are currently stored in `localStorage`. For a production deployment, migrating to secure HTTP-only cookies would be an important security improvement.

## Development and Testing Approach

Development was organized around individual features and their expected behavior.

The implementation and testing process included:

- Breaking the application into backend, frontend, and database responsibilities.
- Defining expected behavior for important application features.
- Writing and running automated tests.
- Validating API responses and handling edge cases.
- Testing authentication, authorization, and booking operations.
- Checking the application through the browser at different screen sizes.
- Fixing issues and verifying changes through the test suite.

The Git history reflects the development process. Commits containing `test: ... (red)` represent failing test cases, followed by `feat: ... (green)` commits that implement the corresponding functionality.

## AI Assistance and Development Tools

AI tools were used selectively as supporting resources during development.

**Claude (Anthropic)** was primarily used as a development assistant for:

- Understanding unfamiliar errors and debugging issues.
- Reviewing code suggestions and possible implementation approaches.
- Troubleshooting TypeScript, React, and backend issues.
- Clarifying library usage and development concepts.
- Getting occasional suggestions for improving code readability and structure.

The main focus throughout development was understanding the application, its architecture, the implementation decisions, and how its different components work together.

AI assistance was used as a supplementary resource rather than as a replacement for understanding or verifying the code. Suggested changes were reviewed and tested before being incorporated into the project.

## Reflection

Building Stubbook provided practical experience with full-stack application development, particularly in connecting a React frontend to a TypeScript backend and managing application data through SQLite.

One of the most important areas of learning was handling booking-related edge cases, especially seat availability, database transactions, authentication, and preserving booking history.

The project also reinforced the importance of separating application responsibilities, validating user input, writing automated tests, and maintaining a consistent API structure.

There are several areas I would like to improve in future iterations, including payment integration, stronger session management, pagination, and additional security measures.

Overall, Stubbook represents a practical implementation of a full-stack event booking system and an opportunity to apply software development concepts to a working application.