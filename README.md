# EventHive API

EventHive is a REST API for an event and ticket booking platform. Organizers create and manage community events, and attendees browse events, book tickets with live seat tracking and cancel their bookings.

It is built with Express 5, TypeScript (strict mode) and PostgreSQL using raw parameterized SQL through the native `pg` driver. No ORM is used.

## Links

| | |
| :--- | :--- |
| **Live API** | https://eventhive-api-mohammed.vercel.app |
| **GitHub Repository** | https://github.com/mohammedhasandev/PH-assignment-2 |
| **Interview Video** | [Watch on Google Drive](https://drive.google.com/file/d/1RDdDeQJA2DXze6F8YazdGHWgL_dS-dtA/view?usp=sharing) |

## Features

- Signup and login with bcrypt password hashing and JWT authentication
- Role-based access control for `attendee` and `organizer`
- Event CRUD for organizers, with ownership checks
- Public event listing with case-insensitive search on title and description
- Ticket booking with seat validation and automatic price calculation
- Booking history and booking cancellation that returns seats to the event
- Seat-count safety under concurrent requests using database transactions and row locks (`SELECT ... FOR UPDATE`)
- Business rules enforced in both the application and the database (`CHECK`, `UNIQUE`, `NOT NULL`, foreign keys)
- Request validation with Zod and a centralized error handler with a custom `AppError` class

## Tech Stack

| Technology | Usage |
| :--- | :--- |
| Node.js 22 | Runtime |
| TypeScript | Strict mode (`strict: true`) |
| Express 5 | Web framework, feature-based modules |
| PostgreSQL (NeonDB) | Database, accessed with `pg` `Pool` and raw parameterized SQL |
| bcryptjs | Password hashing (10 salt rounds) |
| jsonwebtoken | JWT generation and verification |
| Zod | Request body, query and path parameter validation |
| tsup | Production build |
| Vercel | Deployment |

## Project Structure

Each feature module follows a layered flow: `route` → `controller` → `service`.

```text
src/
├── app.ts                    # Express app, middleware and routes
├── server.ts                 # Entry point (DB check + listen locally, export app for Vercel)
├── config/
│   ├── db.ts                 # pg Pool
│   └── env.ts                # Environment variable loading and checks
├── db/
│   ├── schema.sql            # Tables, constraints, indexes and updated_at triggers
│   └── migrate.ts            # Runs schema.sql
├── middleware/
│   ├── auth.middleware.ts    # JWT auth + role authorization
│   ├── error.middleware.ts   # 404 handler + global error handler
│   └── validate.middleware.ts
├── types/
│   └── express.d.ts          # Adds req.user to Express Request
├── utils/
│   ├── AppError.ts
│   ├── idParam.ts
│   ├── jwt.ts
│   ├── sendResponse.ts
│   └── withTransaction.ts
└── modules/
    ├── auth/                 # route, controller, service, validation
    ├── event/                # route, controller, service, validation
    └── booking/              # route, controller, service, validation
```

## Getting Started

### Prerequisites

- Node.js 22 or later
- A PostgreSQL database (for example a free NeonDB project)

### Installation

```bash
git clone https://github.com/mohammedhasandev/PH-assignment-2.git
cd PH-assignment-2
npm install
```

### Environment Variables

Create a `.env` file in the project root, based on `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/eventhive?sslmode=verify-full
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

| Variable | Description |
| :--- | :--- |
| `PORT` | Port for the local server (default `5000`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |

### Database Setup

Create the tables, constraints and triggers:

```bash
npm run db:migrate
```

The script is idempotent, so it is safe to run more than once.

### Run

```bash
npm run dev      # development server with watch mode
npm run build    # production build with tsup
npm start        # run the production build
```

The API is then available at `http://localhost:5000`.

## Database Schema

| Table | Columns |
| :--- | :--- |
| `users` | `id`, `name`, `email` (unique), `password` (hashed), `role` (`attendee` / `organizer`, default `attendee`), `created_at`, `updated_at` |
| `events` | `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (`NUMERIC(10,2)`, ≥ 0), `organizer_id` → `users.id`, `created_at`, `updated_at` |
| `bookings` | `id`, `event_id` → `events.id` (cascade delete), `attendee_id` → `users.id`, `tickets_booked` (> 0), `total_price` (`NUMERIC(10,2)`), `status` (`confirmed` / `cancelled`, default `confirmed`), `created_at`, `updated_at` |

`updated_at` is refreshed automatically by a database trigger on every update.

## Authentication

Protected endpoints expect a JWT in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

The token payload is `{ "id": <user id>, "role": "<role>" }`.

- Missing, malformed, expired or invalid token → `401`
- Valid token but wrong role or not the owner → `403`
- For routes with `:id`, the resource is checked first (`404`), then ownership (`403`)

## API Endpoints

Base URL: `https://eventhive-api-mohammed.vercel.app/api/v1`

| # | Method | Endpoint | Access |
| :-- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | Organizer |
| 4 | `GET` | `/events` (optional `?search=`) | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | Organizer who owns the event |
| 7 | `DELETE` | `/events/:id` | Organizer who owns the event |
| 8 | `POST` | `/bookings` | Attendee or organizer |
| 9 | `GET` | `/bookings` | Any authenticated user |
| 10 | `PATCH` | `/bookings/:id/cancel` | Booking owner |

---

### 1. User Registration

`POST /api/v1/auth/signup`. Public.

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

**Request body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Response `201 Created`**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

### 2. User Login

`POST /api/v1/auth/login`. Public.

**Request body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password (same message for both cases)

---

### 3. Create Event

`POST /api/v1/events`. Protected, `organizer` only.

`organizer_id` is taken from the JWT, never from the body. `available_seats` starts equal to `total_seats`.

**Request body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Response `201 Created`**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `401` missing or invalid token · `403` caller is not an organizer

---

### 4. Get All Events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`. Public.

`search` is an optional case-insensitive partial match (`ILIKE`) on `title` or `description`. Results are ordered newest first. An empty result returns `200` with `"data": []`.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Single Event

`GET /api/v1/events/:id`. Public.

The organizer is loaded with a SQL `JOIN`.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id`. Protected, organizer who created the event.

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required, and only the fields sent are changed.

**Seat adjustment:** when `total_seats` changes, `available_seats = new total_seats - confirmed tickets sold`. If the new total is lower than the tickets already sold, the request is rejected with `400`. Changing `price` affects only future bookings.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure, empty body or `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id`. Protected, organizer who created the event.

An event with `confirmed` bookings cannot be deleted (`400`). Otherwise the event is deleted, and its `cancelled` bookings are removed with it (cascade delete).

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Event Tickets

`POST /api/v1/bookings`. Protected, `attendee` or `organizer`.

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Rules, checked in this order inside one transaction**

1. Event must exist (`404`)
2. Organizers cannot book their own events (`403`)
3. The event date must not have passed (`400`)
4. `available_seats` must be at least `tickets_booked` (`400`)
5. `total_price = event.price * tickets_booked`
6. `available_seats` is decremented and the booking is saved as `confirmed`

**Response `201 Created`**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure, insufficient seats or event already passed · `401` · `403` organizer booking own event · `404` event not found

---

### 9. Get User Bookings

`GET /api/v1/bookings`. Protected, any authenticated user.

Returns only the caller's bookings, newest first, each with a nested `event` object. An empty list returns `200` with `"data": []`.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing or invalid token

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel`. Protected, the user who owns the booking.

**Rules**

1. Booking must exist (`404`) and belong to the caller (`403`)
2. An already cancelled booking returns `409`
3. A booking cannot be cancelled after the event has started (`400`)
4. The status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id or event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

## Response Format

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Business-rule errors return a clear `message`, such as `"Insufficient available seats for this event"`. Stack traces and raw SQL errors are never sent to the client.

| Status | Meaning |
| :--- | :--- |
| `200` | Successful `GET`, `PATCH` or `DELETE` |
| `201` | Resource created |
| `400` | Validation failure or business-rule violation |
| `401` | Missing, expired or invalid token |
| `403` | Wrong role or not the owner |
| `404` | Resource not found |
| `409` | Duplicate email or booking already cancelled |
| `500` | Unexpected server error |

## Deployment

The API is deployed on Vercel and the database is hosted on NeonDB.

```bash
npm run build
vercel --prod
```

`DATABASE_URL`, `JWT_SECRET` and `JWT_EXPIRES_IN` are set as Vercel environment variables.
