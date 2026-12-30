# Contributing

## Principles

- Keep server authorization close to data access; UI hiding is never a security boundary.
- Keep operational workforce reporting separate from patient-identifiable clinical records.
- Validate all external input with Zod.
- Store timestamps in UTC and display attendance in `Africa/Accra`.
- Add loading, empty, error, and unauthorized states to every feature.
- Add an audit event for security-sensitive mutations.

## Local development

Run `npm run check` before submitting changes. This runs the test suite and production build together. Database changes require a migration and an update to `docs/database.md`.

## Branches and commits

Use small feature branches and imperative commit messages. Do not commit `.env.local`, credentials, private exports, or production data.
