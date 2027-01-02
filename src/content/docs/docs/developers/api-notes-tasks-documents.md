---
title: 'API reference: notes, tasks, documents'
description: 'Every Uncava API route for the notes on companies and executives, executives’ tasks and their documents, with parameters and answers.'
keywords:
  - 'notes endpoint'
  - 'tasks endpoint'
  - 'documents endpoint'
  - 'CV upload'
sidebar:
  order: 11
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for notes, tasks, documents, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

## List your own tasks

```http
GET /api/v1/public/me/tasks
```

Needs `tasks:read`. The open tasks of the key's owner across every position, as My tasks shows them, soonest due first. Tasks on business development are counted and left out. A workspace key names whose tasks with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `view` | query | `today`, `overdue`, `upcoming`, `assigned_by_me` (default today) | no | Which of them: due later today, past due, due after today, or given to others |
| `timeZone` | query | string | no | The IANA time zone today is read in; UTC when left out |
| `page` | query | integer (int32) | no | The page, from 0 |
| `size` | query | integer (int32) | no | Rows per page, 1 to 50; 25 when left out |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The tasks, and how many wait under each view | [MyTasks](/docs/developers/api-objects#mytasks) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), or a parameter is not one of its values (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List an executive's documents

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}/documents
```

Needs `documents:read`. Every document on the person, each with its files, newest first.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The documents | [Documents](/docs/developers/api-objects#documents) |
| 400 | The file is empty, too large or of a type Uncava does not keep, or the category is not one of its values (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive, document or file in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## File a document on an executive

```http
POST /api/v1/public/projects/{projectId}/candidates/{candidateId}/documents
```

Needs `documents:write`. A multipart `file`, under the drawer's size and type rules; a file named like one already on the person becomes that document's next version. `category` is guessed from the name when omitted. Send an `Idempotency-Key` so a retry files nothing twice.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this upload, such as a UUID |
| `category` | query | string | no | cv, cover_letter, reference, certificate, assessment or other |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`multipart/form-data`): object

| Answer | When | Body |
| --- | --- | --- |
| 201 | What the upload became | JSON |
| 400 | The file is empty, too large or of a type Uncava does not keep, or the category is not one of its values (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive, document or file in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Download one file of a document

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}/documents/{documentId}/versions/{versionId}/content
```

Needs `documents:read`. Always an attachment, never shown inline; each download is audited as a document leaving Uncava.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `documentId` | path | string (uuid) | yes | The document's id |
| `versionId` | path | string (uuid) | yes | The file's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The file's bytes |  |
| 400 | The file is empty, too large or of a type Uncava does not keep, or the category is not one of its values (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive, document or file in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List an executive's notes

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}/notes
```

Needs `notes:read` and `candidates:read`. The notes about them on this position and on every position, pinned first, then newest first.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive's notes | [Notes](/docs/developers/api-objects#notes) |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Add a note on an executive

```http
POST /api/v1/public/projects/{projectId}/candidates/{candidateId}/notes
```

Needs `notes:write`. About this position, or about them on every position with `forAllPositions`. Written as the key's owner, or the member a workspace key names. A mention written as the composer writes it, `@[Name](user:<id>)`, tells that teammate, as on screen. Send an `Idempotency-Key` so a retry adds nothing twice.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this add, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewNote](/docs/developers/api-objects#newnote)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The note as added | JSON |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Rewrite a note on an executive

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/notes/{noteId}
```

Needs `notes:write`. Its author may rewrite it, or whoever may change anyone's notes. The new text replaces the old, as plain text; its kind is kept unless named, and when it happened, and which meeting it records, are kept. A workspace key names who it writes as with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `noteId` | path | string (uuid) | yes | The note's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NoteRevision](/docs/developers/api-objects#noterevision)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The note as it now reads | [Note](/docs/developers/api-objects#note) |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | The note proves a consent answer (CONSENT_PROOF_LOCKED) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Pin or unpin a note on an executive

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/notes/{noteId}/pin
```

Needs `notes:write`. A pinned note leads the person's notes. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `noteId` | path | string (uuid) | yes | The note's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NotePin](/docs/developers/api-objects#notepin)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The note as it now stands | [Note](/docs/developers/api-objects#note) |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List an executive's tasks

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}/tasks
```

Needs `tasks:read`. The open tasks, soonest due first, then the latest done.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive's tasks | [Tasks](/docs/developers/api-objects#tasks) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), the assignee is not on the position's team (TASK_ASSIGNEE_NOT_ON_TEAM), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position or change the task (FORBIDDEN, TASK_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or task in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Plan a task on an executive

```http
POST /api/v1/public/projects/{projectId}/candidates/{candidateId}/tasks
```

Needs `tasks:write`. For someone on the position's team, due when you say; they are told, as when it is planned on screen. Send an `Idempotency-Key` so a retry plans nothing twice.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this create, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewTask](/docs/developers/api-objects#newtask)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The task as planned | JSON |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), the assignee is not on the position's team (TASK_ASSIGNEE_NOT_ON_TEAM), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position or change the task (FORBIDDEN, TASK_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or task in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List a company's notes

```http
GET /api/v1/public/projects/{projectId}/companies/{companyId}/notes
```

Needs `notes:read` and `companies:read`. Pinned first, then newest first.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The company's notes | [Notes](/docs/developers/api-objects#notes) |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Add a note on a company

```http
POST /api/v1/public/projects/{projectId}/companies/{companyId}/notes
```

Needs `notes:write`. Written as the key's owner, or the member a workspace key names. Send an `Idempotency-Key` so a retry adds nothing twice.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this add, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewNote](/docs/developers/api-objects#newnote)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The note as added | JSON |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Rewrite a note on a company

```http
PUT /api/v1/public/projects/{projectId}/companies/{companyId}/notes/{noteId}
```

Needs `notes:write`. Its author may rewrite it, or whoever may change anyone's notes. The new text replaces the old, as plain text; the kind is kept unless named. A workspace key names who it writes as with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |
| `noteId` | path | string (uuid) | yes | The note's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NoteRevision](/docs/developers/api-objects#noterevision)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The note as it now reads | [Note](/docs/developers/api-objects#note) |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Pin or unpin a note on a company

```http
PUT /api/v1/public/projects/{projectId}/companies/{companyId}/notes/{noteId}/pin
```

Needs `notes:write`. A pinned note leads the company's notes for everyone on the position. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |
| `noteId` | path | string (uuid) | yes | The note's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NotePin](/docs/developers/api-objects#notepin)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The note as it now stands | [Note](/docs/developers/api-objects#note) |
| 400 | A field is missing, too long or not one of its values (VALIDATION_FAILED), a workspace key named no member to write as (API_KEY_ON_BEHALF_OF_REQUIRED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks a scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the note is someone else's (COMPANY_NOTE_NOT_YOURS, PERSON_NOTE_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List who a position's tasks can go to

```http
GET /api/v1/public/projects/{projectId}/task-assignees
```

Needs `tasks:read`. The people on the position's team, and the caller where their workspace role alone lets them work it. A `userId` here is a task's `assigneeUserId`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The people, by name | [Colleagues](/docs/developers/api-objects#colleagues) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), the assignee is not on the position's team (TASK_ASSIGNEE_NOT_ON_TEAM), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position or change the task (FORBIDDEN, TASK_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or task in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Change a task's title, kind, assignee, due time or detail

```http
PUT /api/v1/public/projects/{projectId}/tasks/{taskId}
```

Needs `tasks:write`. Each field sent is changed and each left out is kept; an empty detail clears it. Mark a done task open before changing it; a cancelled one stays as it is (409 TASK_CLOSED). The task's own people, or whoever manages the position's team, may change it; a new assignee is told, as on screen. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `taskId` | path | string (uuid) | yes | The task's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [TaskChange](/docs/developers/api-objects#taskchange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The task as it now stands | [Task](/docs/developers/api-objects#task) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), the assignee is not on the position's team (TASK_ASSIGNEE_NOT_ON_TEAM), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position or change the task (FORBIDDEN, TASK_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or task in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | The task is done or cancelled (TASK_CLOSED) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Cancel a task

```http
DELETE /api/v1/public/projects/{projectId}/tasks/{taskId}
```

Needs `tasks:write`. The task stays in the executive's history, marked cancelled; cancelling one already cancelled changes nothing. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `taskId` | path | string (uuid) | yes | The task's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 204 | Cancelled |  |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), the assignee is not on the position's team (TASK_ASSIGNEE_NOT_ON_TEAM), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position or change the task (FORBIDDEN, TASK_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or task in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Mark a task done, or open it again

```http
PUT /api/v1/public/projects/{projectId}/tasks/{taskId}/status
```

Needs `tasks:write`. The task's own people, or whoever manages the position's team, may change it. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `taskId` | path | string (uuid) | yes | The task's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [TaskStatusChange](/docs/developers/api-objects#taskstatuschange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The task as it now stands | [Task](/docs/developers/api-objects#task) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), the assignee is not on the position's team (TASK_ASSIGNEE_NOT_ON_TEAM), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position or change the task (FORBIDDEN, TASK_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or task in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
