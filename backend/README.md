# Vorsha Backend

Express 5 + TypeScript + Bun + Prisma 7 + Better Auth backend service.

## Prerequisites

- [Bun](https://bun.com) `>= 1.4`
- PostgreSQL `>= 16`

## Setup

1. Install dependencies:

```bash
bun install
```

2. Copy `.env.example` to `.env` and fill in your local values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `BETTER_AUTH_SECRET` — Secret string (at least 32 characters)
- `BETTER_AUTH_URL` — Base URL of this backend (e.g. `http://localhost:4000`)
- `CORS_ORIGINS` — Comma-separated allowed browser origins (e.g. `http://localhost:3000`)

3. Generate the Prisma client and apply database migrations:

```bash
bun run db:generate
bun run db:migrate
```

## Scripts

- `bun run dev` — Start the server in watch mode
- `bun run start` — Start the server
- `bun run typecheck` — Run strict TypeScript typechecking (`bun check`)
- `bun test` — Run tests with Bun's test runner
- `bun run db:generate` — Generate Prisma Client into `src/generated/prisma`
- `bun run db:migrate` — Run `prisma migrate dev`

## Standard API Response Schema

All application endpoints use a standard envelope:

Success (`2xx`):

```json
{
  "data": {},
  "meta": {
    "timestamp": "2026-12-11T09:32:00.000Z",
    "request_id": "..."
  }
}
```

Error (`4xx` / `5xx`):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields failed validation.",
    "details": [
      {
        "field": "email",
        "issue": "Must be a valid email address."
      }
    ]
  },
  "meta": {
    "timestamp": "2026-12-11T09:32:00.000Z",
    "request_id": "..."
  }
}
```

`details` is omitted when not applicable. Better Auth routes under `/api/auth/*` retain Better Auth's native response format.

## Endpoints

- `GET /health/live` — Liveness check (`200` `{ data: { status: "ok" }, meta }`; no DB call)
- `GET /health/ready` — Readiness check (`200` `{ data: { status: "ready", checks: { database: "ok" } }, meta }` when DB responds within timeout, `503` `{ error: { code: "SERVICE_UNAVAILABLE", message: "Database is not available." }, meta }` otherwise)
- `/api/auth/*` — Better Auth routes (email/password enabled)

## Request Validation

Use `validate({ body, query, params })` and `getValidated(res, schemas)` from `src/middlewares/validate.ts`:

```ts
const schemas = {
  body: z.object({ email: z.email() }),
};

router.post("/example", validate(schemas), (req, res) => {
  const { body } = getValidated(res, schemas);
  sendSuccess(req, res, body);
});
```

Validation failures automatically return `400` with `VALIDATION_ERROR` and `{ field, issue }[]` details via the central error handler.
