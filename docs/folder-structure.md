# Folder structure

```text
app/
  (auth)/                 public authentication routes
  (workspace)/            authenticated shell and feature pages
    administration/       admin configuration pages
    directory/            employee directory
  api/                    route handlers grouped by domain
  manifest.js             generated PWA manifest
  globals.css             design tokens and global styles
  layout.js               root metadata and providers
src/
  components/             accessible UI primitives and shared product components
  config/                 navigation and runtime configuration
  db/                     Drizzle schema, client, migrations, seed
  hooks/                  client hooks
  lib/                    shared pure utilities
  server/
    auth/                 session and authorization policies
    integrations/         Ably, S3, push, and email adapters
    services/             domain use cases
    repositories/         database access
    validation/           Zod schemas
  styles/                 optional feature styles
public/icons/             installable app icons
docs/                     architecture and operating documentation
tests/                    unit, integration, and e2e tests
```

Domain code should be organized by responsibility, not by a single giant `utils` file. A feature may own a page, route handler, service, validation schema, and tests while shared concerns remain in `src/server`.
