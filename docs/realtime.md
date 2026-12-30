# Realtime messaging

Clients obtain a short-lived Ably token request from `GET /api/realtime/token` after authenticating. The Ably API key remains server-only. Durable messages are written to PostgreSQL first; Ably is used for realtime delivery and presence, not as the message archive.

Configure `ABLY_API_KEY` only in server environment variables. A future channel client should authorize channel membership on the server before subscribing to a channel name.
