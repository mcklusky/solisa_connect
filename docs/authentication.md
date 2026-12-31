# Authentication and authorization

Auth.js provides secure sessions. Credentials are verified against a bcrypt password hash in PostgreSQL; plaintext passwords are never stored. The server resolves the authenticated user, employee, department memberships, roles, and permissions for every protected request.

## Roles

Super Administrator, HR Administrator, IT Administrator, Management, Department Manager, Supervisor, Employee, and New Employee are seeded roles. Permissions are granular and can be assigned through role mappings; department scope is evaluated separately.

The starting permissions for each role are in `DEFAULT_ROLE_PERMISSIONS` (`src/server/auth/authorization.js`). `npm run db:seed` applies them only to roles that have none, so changes made at `/administration/roles` are kept. Super Administrator always has every permission.

## Accounts

`employees.manage` allows creating, editing, and deactivating employees, and issuing temporary passwords. A temporary password is shown once and must be replaced at first sign-in; until then every other API returns `PASSWORD_CHANGE_REQUIRED`.

- Assigning roles, or editing anyone who holds `roles.manage`, requires `roles.manage`. Without it, new accounts get the Employee role.
- A password can only be reset by someone who already has every permission the employee has.
- Administrators cannot deactivate themselves or change their own roles, so one always remains.

## Sign-in limits

Failed sign-ins are counted in `login_attempts` over 15 minutes. Sign-in is refused, even with the right password, after:

- 5 failures for one email from one address
- 30 failures for one email from any address
- 100 failures from one address across all emails, except from the internet address of an active branch, because staff share that address

Signing in clears the count for that email and address, and a password reset clears it for that email. Limits are in `src/server/auth/login-limit.js`. Client addresses are only used when `TRUSTED_PROXY_MODE` is `true`; otherwise the limit is 5 failures per email from anywhere.

## Enforcement

The session token only identifies the user. `requireSession()` reads their status, roles, and permissions from the database on every request, so role changes and deactivation apply immediately. Route handlers call `requireSession()` and `requirePermission()` before services execute. Services repeat critical ownership and department checks so authorization cannot be bypassed by calling a service from another entry point. The client may hide controls for usability, but it is never trusted.

Attendance check-in/check-out is the only write domain restricted to a place. Every request must come from an active branch in `office_networks`, shown by its location, its exact internet address (ranges are not supported), or both; `docs/attendance.md` describes the check and its limits. The address is the verified client IP from the trusted deployment boundary. Client headers and Wi-Fi SSIDs are not accepted as proof.
