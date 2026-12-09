# Eventora: Event Management & Registration Platform

Organizations sign up, build a landing page for each event without writing code, collect free
registrations through a custom form, and manage participants from a dashboard.

## Tech stack and why

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React 19, Vite, React Router | Component model suits a builder with live preview; Vite starts and builds quickly |
| Styling | Tailwind CSS 4, lucide icons | Responsive layouts without separate CSS files; container queries make the preview accurate |
| Backend | Node.js, Express 5 | Same language as the frontend; Express 5 forwards async errors to the error handler |
| Database | MongoDB with Mongoose | Form fields, page sections and answers differ per event, which fits documents well |
| Validation | Zod | One schema per request body, unknown keys are dropped |
| Auth | JWT in an httpOnly cookie, bcrypt | Scripts cannot read the token; passwords are stored as hashes |
| Files | Cloudinary (local disk fallback) | Hosted images that survive redeploys |
| Email | Nodemailer over SMTP | Works with Gmail, Mailtrap, SendGrid and others |
| Tickets | qrcode, PDFKit | PDF ticket with a QR code |

## Run locally

Requirements: Node 20.19 or newer and MongoDB (local, or a free Atlas cluster).

```bash
npm run install:all
cp server/.env.example server/.env      # set MONGO_URI and JWT_SECRET
npm run seed                            # demo accounts and sample events
npm run dev:server                      # terminal 1, API on :5000
npm run dev:client                      # terminal 2, app on http://localhost:5173
```

Cloudinary and SMTP are optional locally. Without them, files go to `server/uploads` and emails are
only logged in the server console.

Run the tests (the first run downloads a temporary MongoDB):

```bash
npm test
```

## Test credentials (created by `npm run seed`)

| Role | URL | Email | Password |
|---|---|---|---|
| Organization | `/login` | demo@example.com | Demo@12345 |
| Platform admin | `/admin/login` | admin@example.com | Admin@12345 (or `ADMIN_PASSWORD`) |

## Deploy (Render, one web service)

1. Create a MongoDB Atlas cluster and allow access from the service.
2. On Render, create a Web Service from this repository.
3. Build command: `npm run build`. Start command: `npm start`.
4. Add the variables from `server/.env.example`. Set `NODE_ENV=production` and `APP_URL` to the
   service URL. Cloudinary is needed here because the server disk is temporary.
5. Run `npm run seed` once against the Atlas database (from your machine, with that `MONGO_URI`).

Express serves the built React app, so frontend and API share one origin and no CORS setup is needed.

For Gmail SMTP: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, and an App Password as `SMTP_PASS`.
For PDF form uploads on Cloudinary, enable PDF delivery in the account's security settings.

## Project structure

```
server/src
  config/       environment and database connection
  models/       Mongoose schemas
  validators/   Zod schemas
  middleware/   auth, ownership check, validation, upload, errors, rate limit
  routes/       URL to controller mapping
  controllers/  request handlers
  services/     storage, email, ticket
  utils/        small pure helpers
client/src
  api/          fetch wrapper
  context/      auth and toast state
  hooks/        useFetch, useDraft, useUnsavedWarning
  components/   shared UI and the landing page renderer
  pages/        one file per screen; pages/steps holds the event builder
```

## Database schema

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : owns
  EVENT ||--o{ REGISTRATION : receives
  ORGANIZATION ||--o{ REGISTRATION : "denormalized owner"
  EVENT ||--|{ TICKET_CATEGORY : embeds
  EVENT ||--|{ FORM_FIELD : embeds
  EVENT ||--o{ PAGE_SECTION : "embeds (landingPage)"
  REGISTRATION ||--|{ ANSWER : embeds

  ORGANIZATION {
    string name
    string email UK
    string phone
    string passwordHash
    object logo
    boolean isActive
  }
  EVENT {
    objectId organization FK
    string slug UK
    string name
    date startsAt
    date endsAt
    object landingPage
    number maxRegistrations
    number registeredCount
    string status "draft, published, cancelled"
    boolean registrationsClosed
    boolean takenDown
  }
  TICKET_CATEGORY {
    string name
    number quantity
    number registeredCount
  }
  FORM_FIELD {
    string id
    string label
    string type
    boolean required
    array options
  }
  PAGE_SECTION {
    string id
    string type
    string title
    object content
  }
  REGISTRATION {
    string registrationId UK
    objectId event FK
    objectId organization FK
    objectId ticketCategoryId
    string name
    string email "unique per event"
    string phone
  }
  ANSWER {
    string fieldId
    string label
    mixed value
  }
  ADMIN {
    string email UK
    string passwordHash
  }
```

Design decisions:

- **Embedded** categories, fields and sections: always read with the event, and small in number.
- **Separate** registrations: they grow without limit and are searched and paginated.
- Seat counters live on the event, so one atomic update checks both limits and prevents overbooking.
- Each answer stores its label, so old registrations stay readable after the form changes.

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register, login, logout`, `GET /api/auth/me` |
| Organizer | `GET /api/dashboard`, `POST /api/uploads`, `GET, POST /api/events` |
| One event | `GET, DELETE /api/events/:id`, `PUT .../details, media, landing-page, form, tickets`, `POST .../status` |
| Participants | `GET .../stats`, `GET .../registrations`, `GET .../registrations/export`, `GET .../registrations/:regId` |
| Public | `GET /api/public/events/:slug`, `POST .../register, uploads, report`, `GET /api/public/registrations/:regId` and `/ticket` |
| Admin | `POST /api/admin/login, logout`, `GET /api/admin/overview, organizations, events`, `PATCH .../organizations/:id, events/:id` |

## Security

- Passwords hashed with bcrypt (cost 12); the hash is never returned.
- Every organizer query for an event includes the logged-in organization; others get 404.
- Input validated on the server with Zod; registration answers validated against the event's form.
- Uploads checked by file signature, limited to 5 MB.
- Rate limits on login, sign-up and public writes; Helmet security headers.
- `httpOnly`, `SameSite=Lax` cookies; CSV formula injection neutralised; search input escaped.

## Features

**Completed:** all core modules (1 to 9) and responsive UI.

**Bonus completed:** admin panel with event reporting and takedown, three templates, drag-and-drop
reordering, gallery and promotional video, file-upload fields, min/max rules, PDF ticket with QR,
registrations-over-time chart, automated API tests.

**Skipped:** password reset, email verification, QR check-in scanning, custom event URLs.

## Known issues

- Replaced or deleted files are not removed from storage.
- Uploaded participant files are public to anyone who has the (random) URL.
- Landing page changes go live as soon as they are saved; there is no separate draft version.
- Failed emails are marked "failed" but not retried (a job queue would solve this).
- Drag-and-drop does not work on touch screens; the up/down buttons do.
- If the server stops between reserving a seat and saving the registration, that seat stays counted.
  A MongoDB transaction would close this gap.
- Rate limit counters are kept in memory, so they reset on restart.

## Assumptions

- An event takes place on a single day.
- Event times and date filters use one time zone (`APP_TZ_OFFSET`, default IST).
- Full Name and Email are always collected and mandatory.
- One registration per email address per event.
- The public URL does not change when an event is renamed.
- The online joining link is sent only by email to registered participants.
- A cancelled event cannot be reopened. Deleting an event also deletes its registrations.
- Anyone with a registration ID can view its confirmation and ticket.

## AI assistance

Built with the help of an AI coding assistant, as the assignment rules allow.
