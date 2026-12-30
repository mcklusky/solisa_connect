# PWA strategy

The app is installable through a web manifest with name, icons, theme colors, standalone display, and responsive screenshots when available. A service worker should precache only versioned static assets and the application shell.

Never cache private messages, employee records, attendance responses, signed document URLs, or sensitive API responses in a shared cache. Attendance must not queue, replay, or silently complete offline; check-in and check-out require a successful online server response and network verification.

Push notifications use explicit user permission, a server-stored subscription, and revocation handling. Poor connectivity is surfaced with a clear banner and retry controls rather than optimistic writes for security-sensitive actions.

The shell displays browser connectivity state. Service-worker fallback is limited to static same-origin resources; API routes and private product data are excluded from caching.

Document uploads require an online presigned upload and a subsequent authenticated metadata registration. Uploads are never queued offline.
