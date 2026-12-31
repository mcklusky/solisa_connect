# Solis Connect

Solis Connect is a secure, installable workplace PWA for Solis Medical Center. It centralizes employee communication, operations, attendance, tasks, reporting, documents, helpdesk, and leave workflows.

## Status

Phase 1 foundation scaffold: application shell, PWA metadata, API boundaries, database architecture, authorization model, and implementation documentation are in place. Feature modules are intentionally added incrementally.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

For a visual walkthrough without database credentials, open `http://localhost:3000/demo`. Demo content is clearly labeled and isolated from production APIs.

For local environment setup, open `http://localhost:3000/setup`.

## Project documentation

- [Architecture](docs/architecture.md)
- [Folder structure](docs/folder-structure.md)
- [Database design](docs/database.md)
- [Authentication and authorization](docs/authentication.md)
- [Product context](PRODUCT.md)
- [Design system](DESIGN.md)
- [UI and navigation](docs/ui-navigation.md)
- [PWA strategy](docs/pwa.md)
- [Security](docs/security.md)
- [Implementation roadmap](docs/roadmap.md)
- [API conventions](docs/api-conventions.md)
- [Development guide](CONTRIBUTING.md)
- [Deployment](docs/deployment.md)
- [Realtime messaging](docs/realtime.md)
- [Production readiness](docs/production-readiness.md)

## Technology

Next.js App Router, JavaScript, Tailwind CSS, PostgreSQL/Neon, Drizzle ORM, Auth.js, Zod, React Hook Form, Ably, AWS S3, and Vercel.
