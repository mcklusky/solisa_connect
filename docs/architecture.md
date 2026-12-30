# Architecture overview

Solis Connect is a modular monolith initially: one Next.js deployment owns the web UI and authenticated route handlers, with PostgreSQL as the system of record. This keeps authorization and transactions close together while allowing later extraction of high-volume messaging or notification workers.

## Boundaries

- `app/(auth)`: sign-in and account recovery.
- `app/(workspace)`: authenticated product experience.
- `app/api`: server-only HTTP endpoints.
- `src/server`: authorization, validation, services, repositories, integrations, and audit logging.
- `src/db`: Drizzle schema, migrations, and seed data.
- `src/components`: reusable accessible UI primitives and product components.

## Request flow

Browser -> Next.js page or route handler -> session/auth guard -> Zod validation -> permission check -> service transaction -> repository/Drizzle -> audit event -> response.

External services are isolated behind adapters: Ably for realtime, S3 for files, and Web Push for notifications. Attendance writes additionally pass a trusted server-side office-network verifier and fail closed when the deployment cannot establish a trusted client IP.

## Initial deployment

Vercel hosts the application, Neon hosts PostgreSQL, S3 stores private files, and Ably provides realtime fan-out. Sensitive data is never put into public browser caches or client-exposed environment variables.
