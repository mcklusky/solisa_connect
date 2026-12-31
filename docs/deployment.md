# Production deployment

## Services

- Vercel hosts the Next.js application.
- Neon hosts PostgreSQL.
- S3 stores private documents.
- Auth.js manages secure sessions.

## Required environment variables

Configure `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `TRUSTED_PROXY_MODE` in Vercel project settings. Never commit these values or place them in `NEXT_PUBLIC_*` variables.

Run `npm run env:check` before deployment. It reports missing required variables without printing secret values.

## Release sequence

1. Run CI and review the production build.
2. Apply the reviewed Drizzle migrations to Neon before deploying the code that uses them. Sign-in fails if `users.must_change_password` or `login_attempts` is missing.
3. Configure the private S3 bucket, encryption, lifecycle policy, and least-privilege IAM credentials. The credentials need `s3:PutObject` for uploads and `s3:GetObject` for downloads.
4. Configure the trusted Vercel proxy boundary before enabling attendance writes.
5. Provision the first administrator and the default role permissions with `npm run db:seed` using a protected environment session.
6. Verify `/api/health`, authentication, attendance network rejection, private document upload, and PWA installation.

Do not enable attendance writes until trusted client-IP verification has been tested against the deployed Vercel boundary. Fail closed if the IP cannot be established.
