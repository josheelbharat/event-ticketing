# Test report

Generated on 13 December 2026 with `npm run test:coverage` (Node v22.23.5).

| Suite | Tests | Passed | Line coverage |
| --- | --- | --- | --- |
| Server (API) | 90 | 90 | 97.8% |
| Client (UI) | 22 | 22 | 97.9% |

## server coverage

```
------------------|---------|----------|---------|---------|-------------------
File              | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
------------------|---------|----------|---------|---------|-------------------
All files         |   97.14 |    93.84 |   98.03 |   97.84 |                   
 src              |   94.66 |     93.1 |   88.88 |   95.45 |                   
  app.ts          |   78.94 |       50 |   33.33 |   83.33 | 31,56-58          
 src/http         |   96.66 |    94.11 |     100 |   96.36 |                   
  middleware.ts   |    90.9 |    92.85 |     100 |      90 | 46-47             
  validation.ts   |     100 |       95 |     100 |     100 | 7                 
 src/services     |   96.55 |     90.9 |     100 |    98.7 |                   
  auth.ts         |   95.45 |       90 |     100 |     100 | 49                
  bookings.ts     |   96.77 |       90 |     100 |     100 | 15-16             
  events.ts       |   97.05 |    92.85 |     100 |   96.77 | 58                
------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 97.14% ( 306/315 )
Branches     : 93.84% ( 122/130 )
Functions    : 98.03% ( 100/102 )
Lines        : 97.84% ( 273/279 )
================================================================================
```

## client coverage

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   95.15 |     91.9 |   94.81 |   97.88 |                   
 src               |   93.44 |       92 |   96.55 |   96.15 |                   
  api.ts           |   94.11 |    94.11 |   94.44 |   96.15 | 32                
  auth.tsx         |      90 |    83.33 |     100 |   94.73 | 11                
 src/components    |   92.24 |    87.69 |   90.38 |   96.36 |                   
  ...ingDialog.tsx |    92.3 |    82.35 |   85.71 |   95.83 | 57                
  Dialog.tsx       |   81.81 |      100 |      80 |      80 | 29-30             
  EventFilters.tsx |   77.77 |     62.5 |    87.5 |    92.3 | 64                
  ...ormDialog.tsx |   96.87 |     92.3 |     100 |     100 | 76-79             
  Toast.tsx        |    90.9 |      100 |   66.66 |     100 |                   
 src/lib           |   96.87 |       80 |   95.83 |     100 |                   
  hooks.ts         |   95.12 |    66.66 |   92.85 |     100 | 16-20             
 src/pages         |     100 |    97.26 |     100 |     100 |                   
  AdminPage.tsx    |     100 |    93.33 |     100 |     100 | 33                
  EventsPage.tsx   |     100 |       96 |     100 |     100 | 13                
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 95.15% ( 314/330 )
Branches     : 91.9% ( 159/173 )
Functions    : 94.81% ( 128/135 )
Lines        : 97.88% ( 278/284 )
================================================================================
```

## server tests

```
RUN  v5.1.2 ./server

 ✓ tests/startup.test.ts > loadConfig > has working defaults for local development 2ms
 ✓ tests/startup.test.ts > loadConfig > refuses to run in production without a strong JWT secret 1ms
 ✓ tests/startup.test.ts > loadConfig > requires an explicit admin password in production 0ms
 ✓ tests/startup.test.ts > seedDatabase > creates a working admin and sample events, once 821ms
 ✓ tests/startup.test.ts > persistence > keeps data after the database is closed and reopened 269ms
 ✓ tests/events.test.ts > POST /api/events > lets an admin create an event 56ms
 ✓ tests/events.test.ts > POST /api/events > is forbidden for regular users 11ms
 ✓ tests/events.test.ts > POST /api/events > rejects a duplicate event code, ignoring case 13ms
 ✓ tests/events.test.ts > POST /api/events > rejects a blank name 10ms
 ✓ tests/events.test.ts > POST /api/events > rejects an unknown category 9ms
 ✓ tests/events.test.ts > POST /api/events > rejects a negative price 9ms
 ✓ tests/events.test.ts > POST /api/events > rejects a price with fractions of a paisa 8ms
 ✓ tests/events.test.ts > POST /api/events > rejects fractional seats 10ms
 ✓ tests/events.test.ts > POST /api/events > rejects negative seats 9ms
 ✓ tests/events.test.ts > POST /api/events > rejects an unparseable date 9ms
 ✓ tests/events.test.ts > POST /api/events > rejects a date without a time zone 8ms
 ✓ tests/events.test.ts > POST /api/events > rejects a date in the past 8ms
 ✓ tests/events.test.ts > GET /api/events > lists only upcoming events, soonest first 12ms
 ✓ tests/events.test.ts > PUT /api/events/:id > updates only the fields that are sent 11ms
 ✓ tests/events.test.ts > PUT /api/events/:id > accepts the event keeping its own code 10ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects another event's code and changes nothing 12ms
 ✓ tests/events.test.ts > PUT /api/events/:id > allows editing a past event as long as its date is left alone 10ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects moving an event into the past 9ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects an empty update 10ms
 ✓ tests/events.test.ts > PUT /api/events/:id > is forbidden for regular users 9ms
 ✓ tests/events.test.ts > PUT /api/events/:id > returns 404 for event id 999 9ms
 ✓ tests/events.test.ts > PUT /api/events/:id > returns 404 for event id abc 9ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > removes the event and frees its code 16ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > is forbidden for regular users 9ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > returns 404 once already deleted 10ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by partial name, any case 13ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by partial venue 12ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by category 12ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by start of a date range 11ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by whole last day of a date range 11ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by exact instants 12ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by price range, inclusive 11ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by combined filters 11ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by a literal % sign 11ms
 ✓ tests/events.test.ts > GET /api/events/search > filters by blank values as no filter 15ms
 ✓ tests/events.test.ts > GET /api/events/search > hides past events unless asked to include them 13ms
 ✓ tests/events.test.ts > GET /api/events/search > rejects a non-numeric price 11ms
 ✓ tests/events.test.ts > GET /api/events/search > rejects an inverted price range 11ms
 ✓ tests/events.test.ts > GET /api/events/search > rejects an inverted date range 11ms
 ✓ tests/events.test.ts > GET /api/events/search > rejects an impossible date 11ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > records the booking and reduces the seats available 66ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > keeps the price paid when the event price later changes 19ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > can sell the very last seat 13ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a ticket count of 0 without touching seats 13ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a ticket count of -1 without touching seats 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a ticket count of 1.5 without touching seats 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a ticket count of "2" without touching seats 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a ticket count of null without touching seats 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a ticket count of undefined without touching seats 13ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects more tickets than are available 14ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > never oversells when requests arrive together 13ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > refuses to book at the start time 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > refuses to book after it has started 14ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > returns 404 for an unknown event 11ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > increases the seats available 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > is forbidden for regular users 11ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects 0 seats 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects -5 seats 11ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects 2.5 seats 12ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects "5" seats 12ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > returns only the caller's bookings, newest first 15ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > marks bookings for started events as no longer cancellable 16ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > cancels the booking and returns the seats 13ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > cannot be done twice 17ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused for another user 13ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused for an admin who did not make it 12ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused once the event has started 13ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > returns 404 for an unknown booking 12ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > cancels upcoming bookings but keeps them in history 13ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > leaves bookings for an event that already happened as confirmed 13ms
 ✓ tests/auth.test.ts > POST /api/auth/register > creates a user and returns a token without exposing the password 45ms
 ✓ tests/auth.test.ts > POST /api/auth/register > stores a hash, never the plain password 7ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an email that is already registered, ignoring case 9ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a missing name 4ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a malformed email 4ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a short password 3ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a password bcrypt would truncate 3ms
 ✓ tests/auth.test.ts > POST /api/auth/register > ignores an attempt to self-assign the admin role 6ms
 ✓ tests/auth.test.ts > POST /api/auth/login > returns a token for valid credentials 8ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects a wrong password with the same message 7ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects an unknown email with the same message 8ms
 ✓ tests/auth.test.ts > protected routes > respond 401 with no token 3ms
 ✓ tests/auth.test.ts > protected routes > respond 401 with a forged token 3ms
 ✓ tests/auth.test.ts > request handling > reports malformed JSON as a client error 4ms
 ✓ tests/auth.test.ts > request handling > returns a JSON 404 for unknown API routes 3ms

 Test Files  4 passed (4)
      Tests  90 passed (90)
   Start at  15:45:50
   Duration  2.94s (tests 81%, import 18%, transform 1%)
```

## client tests

```
RUN  v5.1.2 ./client

stderr | tests/events.test.tsx > events page > lets only bookable events be booked
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/events.test.tsx > events page > lets only bookable events be booked 99ms
 ✓ tests/events.test.tsx > events page > books the chosen number of tickets and refreshes the seats 77ms
 ✓ tests/events.test.tsx > events page > will not submit a ticket count of "0" 44ms
 ✓ tests/events.test.tsx > events page > will not submit a ticket count of "6" 41ms
 ✓ tests/events.test.tsx > events page > will not submit a ticket count of "1.5" 47ms
 ✓ tests/events.test.tsx > events page > will not submit a ticket count of "" 31ms
 ✓ tests/events.test.tsx > events page > shows the server message when a booking is refused 33ms
 ✓ tests/events.test.tsx > events page > searches with the chosen filters 599ms
 ✓ tests/auth.test.tsx > signing in > sends visitors without a session to the login form 64ms
stderr | tests/auth.test.tsx > signing in > logs in and shows the events
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/auth.test.tsx > signing in > logs in and shows the events 140ms
 ✓ tests/auth.test.tsx > signing in > shows why a login failed 79ms
 ✓ tests/auth.test.tsx > signing in > registers a new account 138ms
 ✓ tests/auth.test.tsx > signing in > returns to the login form when the session has expired 15ms
 ✓ tests/auth.test.tsx > signing in > logs out 18ms
stderr | tests/admin.test.tsx > manage events > is hidden from regular users
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/admin.test.tsx > manage events > is hidden from regular users 78ms
 ✓ tests/admin.test.tsx > manage events > adds an event 203ms
 ✓ tests/admin.test.tsx > manage events > sends only the edited fields and shows a duplicate code error 64ms
 ✓ tests/admin.test.tsx > manage events > adds seats 41ms
 ✓ tests/admin.test.tsx > manage events > deletes only after confirmation 30ms
 ✓ tests/bookings.test.tsx > my bookings > offers cancellation only where it is still allowed 93ms
 ✓ tests/bookings.test.tsx > my bookings > cancels after confirmation 46ms
 ✓ tests/bookings.test.tsx > my bookings > points to the events page when there is nothing booked 9ms

 Test Files  4 passed (4)
      Tests  22 passed (22)
   Start at  15:45:53
   Duration  4.05s (tests 53%, environment 32%, setup 7%, import 6%, transform 1%)

    Isolate  4 workers spawned · ~370ms startup each (spawn + environment, per file)
             at least ~1.11s faster with isolate: false — reuses workers across files instead of one per file
```
