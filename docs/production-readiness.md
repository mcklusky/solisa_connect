# Production readiness checklist

## Implemented foundation

- Next.js App Router PWA shell
- Exact Solis Hospital branding assets
- Auth.js credentials boundary and protected workspace routes
- PostgreSQL/Drizzle schema and reviewed foundation migration
- RBAC and backend permission guards
- Attendance accepted only at a registered branch, by location, internet address or both
- Durable messaging, Ably token/presence foundation, and read receipts
- Announcements, tasks, reports, documents, leave, helpdesk, assets, and notifications foundations
- Private S3 presigned upload flow
- Audit logging for sensitive network changes
- CI workflow, linting, tests, production build, loading/error/404 states

## Required before production launch

- Configure Neon `DATABASE_URL` and apply migrations.
- Generate a high-entropy production `AUTH_SECRET`/`NEXTAUTH_SECRET`.
- Provision the first administrator with a protected environment session.
- Add every branch, then test check-in from a phone there and from somewhere else. Configure trusted Vercel proxy handling if a branch uses its internet address.
- Configure private S3 bucket policy, IAM least privilege, encryption, lifecycle, and malware scanning.
- Configure `ABLY_API_KEY` and verify channel authorization before enabling realtime clients.
- Add rate limiting at the deployment boundary for uploads, messaging, and mutations. Sign-in attempts are already limited; see `docs/authentication.md`.
- Complete accessibility review with keyboard navigation and screen reader testing.
- Run backup/restore drills for Neon and validate incident/audit procedures.
- Perform a security review of authorization scope, file access, logging, and PII handling.

The application is a strong implementation foundation, but production launch should wait until the external services and security controls above are configured and tested with real credentials.
