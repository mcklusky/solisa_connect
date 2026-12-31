# Realtime messaging

Clients obtain a short-lived Ably token request from `GET /api/realtime/token` after authenticating. The Ably API key remains server-only. Durable messages are written to PostgreSQL first; Ably is used for realtime delivery and presence, not as the message archive.

Configure `ABLY_API_KEY` only in server environment variables. Each token is limited to `channel:<id>` for the channels the user belongs to, with subscribe and presence only. Clients cannot publish; messages are sent through the API. Request a new token after joining a channel.

Without `ABLY_API_KEY`, or when the live connection drops, an open channel refreshes every 15 seconds and says so. A message that is saved but cannot be broadcast still counts as sent.

Unread counts come from `message_reads`. Opening a channel calls `POST /api/channels/[channelId]/read`. Channel administrators add and remove people under `/api/channels/[channelId]/members`; anyone can leave, except the only administrator.

This endpoint returns the bare token request instead of the usual `{ data, error, requestId }` envelope, because Ably reads the `authUrl` response directly.
