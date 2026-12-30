# API conventions

Route handlers return consistent JSON envelopes:

```json
{ "data": {}, "error": null, "requestId": "..." }
```

Errors use `{ "data": null, "error": { "code": "...", "message": "..." }, "requestId": "..." }` with an appropriate HTTP status. Protected handlers must call the session and permission guards before database work. Use cursor pagination for messages and audit logs, idempotency keys for retried mutations, and UTC ISO timestamps in transport. Never return secrets or unrestricted internal records.
