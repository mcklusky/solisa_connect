# Realtime messaging

Clients obtain a short-lived Ably token request from `GET /api/realtime/token` after authenticating. The Ably API key remains server-only. Durable messages are written to PostgreSQL first; Ably is used for realtime delivery and presence, not as the message archive.

Configure `ABLY_API_KEY` only in server environment variables. Each token is limited to `channel:<id>` for the channels the user belongs to, with subscribe and presence only. Clients cannot publish; messages are sent through the API. Request a new token after joining a channel.

This endpoint returns the bare token request instead of the usual `{ data, error, requestId }` envelope, because Ably reads the `authUrl` response directly.
