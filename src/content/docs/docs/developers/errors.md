---
title: API errors
description: Every Uncava API error is an RFC 9457 problem document with a stable code. The full list of codes, what each means and what to do.
keywords:
  - error codes
  - problem details
  - RFC 9457
  - status codes
  - troubleshooting
  - correlationId
sidebar:
  order: 4
lastUpdated: 2026-11-29
---

Every error answers `application/problem+json`, as [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) describes:

```json
{
  "type": "https://lightmove.app/errors/api-key-scope-missing",
  "title": "Forbidden",
  "status": 403,
  "detail": "This API key does not carry the scope this request needs",
  "instance": "/api/v1/public/projects/…/companies",
  "code": "API_KEY_SCOPE_MISSING",
  "requiredScope": "companies:read",
  "timestamp": "2026-10-05T12:00:00Z",
  "correlationId": "…"
}
```

- **Switch on `code`, never on `detail`.** Codes are stable; the wording of `detail` can change.
- **Quote `correlationId`** when you ask us for help. It finds your request in our logs.
- `requiredScope` appears only on `API_KEY_SCOPE_MISSING`.

## Codes

| Status | Code                            | When                                                                                                  | What to do                                               |
| ------ | ------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 400    | `VALIDATION_FAILED`             | A parameter is out of range or not one of its values, or a body holds a field the route does not take | Fix the request; `detail` says which field               |
| 400    | `PUBLIC_API_UNIVERSE_TOO_LARGE` | A stage too large for one universe read                                                               | Page through the companies and candidates routes instead |
| 400    | `API_KEY_ON_BEHALF_OF_REQUIRED` | A workspace key doing a person's change without `Uncava-On-Behalf-Of`                                 | Name the member it acts for                              |
| 400    | `API_KEY_ON_BEHALF_OF_INVALID`  | `Uncava-On-Behalf-Of` sent by a personal key, or naming no active staff member                        | Drop the header, or name an active member                |
| 400    | `IDEMPOTENCY_KEY_INVALID`       | An `Idempotency-Key` that is blank, longer than 255 characters or not printable                       | Send a UUID                                              |
| 401    | `API_KEY_INVALID`               | The key is missing, malformed, unknown, revoked or expired, or its owner lost access                  | Check the header, or make a new key                      |
| 403    | `API_KEY_SCOPE_MISSING`         | The key lacks the scope the route needs                                                               | Make a key with the scope in `requiredScope`             |
| 403    | `FORBIDDEN`                     | A personal key's owner is not on that position, or may not change it                                  | Ask the position's lead to add them                      |
| 403    | `EXTERNAL_WRITES_DISABLED`      | A change in a workspace whose admin has not allowed changes through API keys                          | Ask an admin to allow them                               |
| 404    | `NOT_FOUND`                     | No such record in the key's workspace, or an id from another position                                 | Check the id belongs to this position                    |
| 409    | `CANDIDATE_ALREADY_MAPPED`      | The executive is already on the position                                                              | Read them instead of adding them                         |
| 409    | `IDEMPOTENCY_IN_PROGRESS`       | A request with this `Idempotency-Key` is still running                                                | Wait, then retry with the same key                       |
| 412    | `PRECONDITION_FAILED`           | `If-Match` names a version the record has moved past                                                  | Read the record again and decide again                   |
| 422    | `IDEMPOTENCY_KEY_REUSED`        | This `Idempotency-Key` was already used for a different request                                       | Make a new key for a new request                         |
| 428    | `PRECONDITION_REQUIRED`         | A removal sent without `If-Match`                                                                     | Send the `ETag` you read                                 |
| 429    | `RATE_LIMITED`                  | Too many requests                                                                                     | Wait the seconds in `Retry-After`, then retry            |

A write route that is not switched on for your deployment answers `404`, as if it did not exist.

Next: [Paging and rate limits](/docs/developers/paging-and-limits).
