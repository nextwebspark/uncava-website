---
title: 'API reference: executives'
description: 'Every Uncava API route for a position’s executives: listing, reading, adding, changing status and stage, reasons for leaving, and removing.'
keywords:
  - 'candidates endpoint'
  - 'status'
  - 'pipeline'
  - 'exit reasons'
  - 'GET /candidates'
sidebar:
  order: 10
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for executives, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

## List a position's executives

```http
GET /api/v1/public/projects/{projectId}/candidates
```

Needs `candidates:read`. `contacts` is filled only with `candidates.contacts:read`, `compensation` only with `candidates.compensation:read`, and `localNational`, `nationality` and `gender` only with `candidates.demographics:read`; otherwise they are null. First mapped first.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `status` | query | string | no | Only executives at this status key of the workspace's pipeline, such as identified, contacted, engaged, interested, notInterested, offLimits or outOfScope |
| `companyId` | query | string (uuid) | no | Only executives mapped at this company: a Company's id from the companies route |
| `q` | query | string | no | Only executives whose name, title or employer contains this, ignoring case |
| `stage` | query | `inUniverse`, `shortlisted`, `declined` | no | Only executives listed at this stage. Each executive holds a stage of their own: their company's when mapped, then wherever they were moved |
| `page` | query | integer (default 0, min 0) | no | Page number, from 0 |
| `size` | query | integer (default 25, min 1, max 100) | no | Rows per page |

| Answer | When | Body |
| --- | --- | --- |
| 200 | One page of executives | [CandidatePage](/docs/developers/api-objects#candidatepage) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Add an executive to a position

```http
POST /api/v1/public/projects/{projectId}/candidates
```

Needs `candidates:write`. Adds them as the Add form does, refusing the same duplicates and suppressed people. Send an `Idempotency-Key` (a UUID you make) so a retry after a dropped answer adds no one twice: the same key and body within 24 hours answers the first result, with `Idempotent-Replayed: true`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this create, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewCandidate](/docs/developers/api-objects#newcandidate)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The executive as added | JSON |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | That person is already on the position, or a request with this Idempotency-Key is still running (IDEMPOTENCY_IN_PROGRESS) | [Problem](/docs/developers/api-objects#problem) |
| 422 | This Idempotency-Key was used for a different request (IDEMPOTENCY_KEY_REUSED) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Put people of the talent pool on a position

```http
POST /api/v1/public/projects/{projectId}/candidates/from-people
```

Needs `people:write` and `candidates:write`, and someone who may both manage the talent pool and work the position. Each becomes one of its executives; those already on it are kept as they are, and the workspace's suppression list and restricted processing leave some out. Adding the same people again adds nobody. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [PeopleToPosition](/docs/developers/api-objects#peopletoposition)

| Answer | When | Body |
| --- | --- | --- |
| 200 | How many were added, and why any were not | [PeopleAdded](/docs/developers/api-objects#peopleadded) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Get one of a position's executives

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}
```

Needs `candidates:read`. `contacts` and `compensation` follow the same scopes as on the candidates route. The `ETag` header is the executive's version: send it back as `If-Match` to remove them.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive | [Candidate](/docs/developers/api-objects#candidate) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, or no such executive on it (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Change an executive's details

```http
PATCH /api/v1/public/projects/{projectId}/candidates/{candidateId}
```

Needs `candidates:write`. Changes only the fields sent; the rest is kept, and an empty string clears one. The profile is the person's, so every position that maps them reads the change. Contacts, pay and background are changed on screen.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [CandidateChange](/docs/developers/api-objects#candidatechange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive as they now stand | [Candidate](/docs/developers/api-objects#candidate) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | Somebody else on the position has that name at that company, or holds that LinkedIn profile | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Remove an executive from a position

```http
DELETE /api/v1/public/projects/{projectId}/candidates/{candidateId}
```

Needs `candidates:write`, and `If-Match` carrying the `ETag` you last read, so a removal named from a stale view is refused. Removes this position's research on the person; their company and their place on other positions stay.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `If-Match` | header | string | yes | The ETag of the executive as you last read them |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 204 | Removed |  |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 412 | The executive changed since that ETag (PRECONDITION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 428 | No If-Match was sent (PRECONDITION_REQUIRED) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Change why an executive left the process

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/exit-reason
```

Needs `candidates:write`. For someone already at a status that is a way out: gives another reason, or another note. A status change gives the first one.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [ExitReasonChange](/docs/developers/api-objects#exitreasonchange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive as they now stand | [Candidate](/docs/developers/api-objects#candidate) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Move an executive to another stage

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/stage
```

Needs `candidates:write`. Moves this executive alone; their company and its other executives stay where they are.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [StageChange](/docs/developers/api-objects#stagechange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive at their new stage | [Candidate](/docs/developers/api-objects#candidate) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Change an executive's status

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/status
```

Needs `candidates:write`. Moves the executive to a status of the workspace's pipeline, with a reason and note where that status asks for them, exactly as the status pill does.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [StatusChange](/docs/developers/api-objects#statuschange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive as they now stand | [Candidate](/docs/developers/api-objects#candidate) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List why an executive may leave the process

```http
GET /api/v1/public/projects/{projectId}/exit-reasons
```

Needs `candidates:read`, and someone who may work the position. The workspace's reasons, each with the status keys it is offered at: a status change to one of those keys names one as its `reasonId`. A status no reason lists takes none.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The reasons, in the workspace's order | [ExitReasons](/docs/developers/api-objects#exitreasons) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
