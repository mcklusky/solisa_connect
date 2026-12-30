# Authentication and authorization

Auth.js provides secure sessions. Credentials are verified against a bcrypt password hash in PostgreSQL; plaintext passwords are never stored. The server resolves the authenticated user, employee, department memberships, roles, and permissions for every protected request.

## Roles

Super Administrator, HR Administrator, IT Administrator, Management, Department Manager, Supervisor, Employee, and New Employee are seeded roles. Permissions are granular and can be assigned through role mappings; department scope is evaluated separately.

## Enforcement

Role and permission claims are resolved from the employee-to-role mappings during sign-in and carried in the signed session token. Route handlers call `requireSession()` and `requirePermission()` before services execute. Services repeat critical ownership and department checks so authorization cannot be bypassed by calling a service from another entry point. The client may hide controls for usability, but it is never trusted.

Attendance check-in/check-out is the only network-restricted write domain. The server obtains the verified client IP from the trusted deployment boundary, compares it with active CIDR entries in `office_networks`, and rejects unverifiable or unauthorized requests. Client headers and Wi-Fi SSIDs are not accepted as proof.
