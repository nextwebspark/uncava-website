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
lastUpdated: 2026-12-28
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

## Codes for one kind of change

| Status | Code                                                                           | When                                                                              | What to do                                                        |
| ------ | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 400    | `EXIT_REASON_REQUIRED`                                                         | A status that leaves the process, sent without a reason                           | Send a `reasonId` from the exit-reasons route                     |
| 400    | `EXIT_REASON_NOTE_REQUIRED`                                                    | The reason needs a note                                                           | Send a `note`                                                     |
| 409    | `EXIT_REASON_NOT_OFFERED`                                                      | The reason is not offered at that status, or the executive already has the status | Choose one that lists the status, or change it on their record    |
| 409    | `EXIT_REASON_RETIRED`                                                          | The workspace no longer uses that reason                                          | Choose another                                                    |
| 400    | `TASK_ASSIGNEE_NOT_ON_TEAM`                                                    | The task's assignee is not on the position's team                                 | Choose someone from the task-assignees route                      |
| 403    | `TASK_NOT_YOURS`                                                               | Only whoever set the task, whoever holds it or the lead can change it             | Ask one of them                                                   |
| 409    | `TASK_CLOSED`                                                                  | The task is done or cancelled                                                     | Mark a done task open first. A cancelled one stays as it is       |
| 403    | `PERSON_NOTE_NOT_YOURS`, `COMPANY_NOTE_NOT_YOURS`                              | Only a note's author or an admin can rewrite it                                   | Add a note of your own                                            |
| 400    | `PERSON_OWNER_NOT_STAFF`                                                       | A person's owner must be a staff member                                           | Choose someone from the owners route                              |
| 400    | `MEETING_SLOT_INVALID`                                                         | The time cannot be booked                                                         | Choose one from the free times                                    |
| 400    | `OUTREACH_ADDRESS_NOT_ON_FILE`                                                 | The invite's address is not on file for the executive                             | Leave it out to use the first on file                             |
| 409    | `MEETING_SLOT_TAKEN`                                                           | The time is no longer free                                                        | Read the free times again                                         |
| 409    | `MEETING_DO_NOT_CONTACT`, `PERSON_PROCESSING_RESTRICTED`                       | The executive must not be contacted                                               | Do not book                                                       |
| 409    | `MAILBOX_NOT_CONNECTED`, `MAILBOX_RECONNECT_NEEDED`                            | The person booking has no working calendar connection                             | They [connect their mailbox](/docs/outreach/connect-your-mailbox) |
| 409    | `ZOOM_NOT_CONNECTED`, `ZOOM_RECONNECT_NEEDED`                                  | A Zoom call without a working Zoom connection                                     | They connect Zoom, or choose another `video`                      |
| 403    | `MEETING_NOT_YOURS`                                                            | The call is on someone else's calendar                                            | Ask them to change it                                             |
| 409    | `MEETING_NOT_EDITABLE`, `MEETING_GONE`                                         | The call was not booked in Uncava, has begun or has left the calendar             | Change it in the calendar                                         |
| 502    | `MEETING_BOOK_UNCONFIRMED`                                                     | The calendar did not confirm the booking, and the invite may have gone            | List the meetings before you book again                           |
| 502    | `MEETING_CALENDAR_UNAVAILABLE`, `MEETING_BOOK_FAILED`, `MEETING_UPDATE_FAILED` | The calendar could not be read or changed                                         | Check the calendar, then try again                                |

A write route that is not switched on for your deployment answers `404`, as if it did not exist.

Next: [Paging and rate limits](/docs/developers/paging-and-limits).
