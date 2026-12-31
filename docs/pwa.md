# PWA strategy

The app is installable through a web manifest with name, icons, theme colors, standalone display, and responsive screenshots when available. The service worker (`public/sw.js`) stores one file, `/offline.html`, and shows it when a page cannot be reached.

Never cache private messages, employee records, attendance responses, signed document URLs, or sensitive API responses in a shared cache. Attendance must not queue, replay, or silently complete offline; check-in and check-out require a successful online server response and network verification.

Push notifications use explicit user permission, a server-stored subscription, and revocation handling. Poor connectivity is surfaced with a clear banner and retry controls rather than optimistic writes for security-sensitive actions.

The shell shows a banner while the browser is offline, and forms keep what was typed when a request fails. API responses, pages and private data are never cached by the service worker.

Document uploads require an online presigned upload and a subsequent authenticated metadata registration. Uploads are never queued offline.
