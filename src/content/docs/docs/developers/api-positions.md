---
title: 'API reference: positions'
description: 'Every Uncava API route for the calling key, positions, a position’s brief, summary and whole stages, and links into Uncava, with parameters.'
keywords:
  - 'projects endpoint'
  - 'universe'
  - 'summary'
  - 'brief'
  - 'report'
  - 'statuses'
  - 'links'
  - 'GET /projects'
sidebar:
  order: 8
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for positions, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

## List the client or business unit records

```http
GET /api/v1/public/clients
```

Needs `projects:read`. The live records a new position may be opened under, by name; `q` keeps those whose name contains it, ignoring case.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `q` | query | string | no | Text the name contains, ignoring case |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The records | [Clients](/docs/developers/api-objects#clients) |
| 400 | A parameter is malformed (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Describe the calling key

```http
GET /api/v1/public/me
```

Needs no scope. Useful to check a key works before reading anything with it.

| Answer | When | Body |
| --- | --- | --- |
| 200 | The key, its workspace and its scopes | [CallingKey](/docs/developers/api-objects#callingkey) |
| 401 | The key is missing, invalid, revoked or expired | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests on this key; wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List positions

```http
GET /api/v1/public/projects
```

Needs `projects:read`. A personal key lists the positions its owner can open; a workspace key lists every position. Newest first.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `title` | query | string | no | Only positions whose title contains this, ignoring case |
| `page` | query | integer (default 0, min 0) | no | Page number, from 0 |
| `size` | query | integer (default 25, min 1, max 100) | no | Rows per page |

| Answer | When | Body |
| --- | --- | --- |
| 200 | One page of positions | [ProjectPage](/docs/developers/api-objects#projectpage) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Open a position

```http
POST /api/v1/public/projects
```

Needs `projects:write` and the right to open positions. Its client is one the workspace holds (`clientId`) or a new one named here (`newClientName`), never both. Whoever opens it becomes its lead; a workspace key opens one only for a member, named with `Uncava-On-Behalf-Of`, who then leads it. Send an `Idempotency-Key` so a retry opens one.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this create, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewProject](/docs/developers/api-objects#newproject)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The position as opened | JSON |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Get one position

```http
GET /api/v1/public/projects/{projectId}
```

Needs `projects:read`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The position | [Project](/docs/developers/api-objects#project) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List what happened on a position

```http
GET /api/v1/public/projects/{projectId}/activity
```

Needs `projects:read`, `companies:read` and `candidates:read`. What the team did, newest first: companies and executives added and moved, imports, exports and changes to the brief.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `cursor` | query | string | no | The `nextCursor` of the page before |
| `limit` | query | integer (int32) | no | Entries per page, 1 to 50; 20 when left out |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The entries | [Activity](/docs/developers/api-objects#activity) |
| 400 | A parameter is malformed (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Read a position's brief

```http
GET /api/v1/public/projects/{projectId}/brief
```

Needs `projects:read`, and for a personal key a seat that works the position. The role, its place and reporting line, what it is responsible for and what executives are assessed on. `compensation` is filled only with `candidates.compensation:read`. The brief's internal notes are never sent.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The brief; blank where nothing has been written | [ProjectBrief](/docs/developers/api-objects#projectbrief) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Change a position's brief

```http
PATCH /api/v1/public/projects/{projectId}/brief
```

Needs `projects:write` and the right to edit the position. Changes only the fields sent; the rest is kept, and an empty string clears one. `responsibilities` and `criteria` each replace the whole list, so read the brief first and send back what should stay. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [BriefChange](/docs/developers/api-objects#briefchange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The brief as it now stands, its pay left out | [ProjectBrief](/docs/developers/api-objects#projectbrief) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Get a link to do something in Uncava

```http
GET /api/v1/public/projects/{projectId}/links
```

Needs `projects:read`. For what the API does not do (sending an email, finding contact details, removing an executive over MCP, an import that enriches), the address of the screen where a person does it. The link carries no token: whoever opens it signs in as themselves, and the screen's own permissions apply.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `action` | query | `open_position`, `open_executive`, `open_company`, `send_email`, `book_meeting`, `find_contact`, `remove_executive`, `enrol_in_sequence`, `import_spreadsheet`, `upload_document`, `add_company`, `find_executives`, `manage_team`, `view_report` | yes | What the link is for, one of: open_position, open_executive, open_company, send_email, book_meeting, find_contact, remove_executive, enrol_in_sequence, import_spreadsheet, upload_document, add_company, find_executives, manage_team, view_report |
| `candidateId` | query | string (uuid) | no | The executive's id within the position, for an action on an executive |
| `companyId` | query | string (uuid) | no | The company's id within the position, for open_company |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The link | [Handoff](/docs/developers/api-objects#handoff) |
| 400 | The action is not one of the list, or it needs a record that was not named (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING) or the caller may not open the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or company in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Read a position's report

```http
GET /api/v1/public/projects/{projectId}/report
```

Needs `companies:read` and `candidates:read`. The report's progress and market, worked out as of now: companies and executives mapped, the pace week by week, and where the executives sit by sector, level and country. Pay and diversity stay on the report itself.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The report | [ProjectReport](/docs/developers/api-objects#projectreport) |
| 400 | A parameter is malformed (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Summarise one position

```http
GET /api/v1/public/projects/{projectId}/summary
```

Needs `projects:read`. Its companies at each stage, its executives at each status and its dates, in one call: the counts the companies and candidates routes would page through.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The position's summary | [ProjectSummary](/docs/developers/api-objects#projectsummary) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Set a position's target date

```http
PUT /api/v1/public/projects/{projectId}/target-date
```

Needs `projects:write` and the right to edit the position, as its team's own do. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [TargetDate](/docs/developers/api-objects#targetdate)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The position as it now stands | [Project](/docs/developers/api-objects#project) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Read a stage with its executives

```http
GET /api/v1/public/projects/{projectId}/universe
```

Needs `companies:read` and `candidates:read`. Every company of the stage, each with the executives mapped at it, unpaged; on inUniverse, executives at no company come back in `unassigned`. `contacts` and `compensation` follow the same scopes as on the candidates route. A stage too large for one call is refused with PUBLIC_API_UNIVERSE_TOO_LARGE, never cut short; page through the companies and candidates routes instead.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `stage` | query | `inUniverse`, `shortlisted`, `declined` (default inUniverse) | no | The stage to read |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The whole stage | [Universe](/docs/developers/api-objects#universe) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List the pipeline's statuses

```http
GET /api/v1/public/statuses
```

Needs `candidates:read`. The `key` of one is what a status change sends; the reasons for leaving the process are on the exit-reasons route. Retired statuses are listed and marked.

| Answer | When | Body |
| --- | --- | --- |
| 200 | The statuses | [Statuses](/docs/developers/api-objects#statuses) |
| 400 | A parameter is malformed (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
