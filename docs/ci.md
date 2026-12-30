# Continuous integration

GitHub Actions runs on pushes to the main branch and on pull requests. The validation job installs the lockfile dependencies, executes the Vitest suite, and creates a production Next.js build.

Keep secrets out of CI unless a test explicitly needs them. Database migrations and production provisioning should run through a separately approved deployment workflow, not automatically on every pull request.
