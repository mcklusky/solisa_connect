# Security baseline

- Use secure Auth.js sessions and rotate secrets through deployment configuration.
- Validate request bodies, query parameters, upload metadata, and route identifiers with Zod.
- Use Drizzle parameterized queries and least-privilege database credentials.
- Apply rate limits to authentication, messaging, uploads, and mutation endpoints.
- Restrict uploads by size, MIME type, extension, malware scanning policy, and private S3 storage.
- Use short-lived server-issued S3 presigned URLs; never expose AWS credentials or public bucket URLs to the browser.
- Record actor, action, target, timestamp, request correlation ID, and outcome in `audit_logs` for sensitive mutations.
- Configure trusted proxy handling explicitly for Vercel before enabling attendance writes; fail closed when the client IP is not trustworthy.
- Keep secrets server-only and review logs for accidental PII or tokens.
- Back up PostgreSQL and test restoration procedures.
- Run the security unit tests before changing authorization or attendance-network logic.
