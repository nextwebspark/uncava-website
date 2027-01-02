---
title: 'API reference: columns and people'
description: 'Every Uncava API route for a position’s own columns and the talent pool’s people: tags, owners and do not contact, with parameters and answers.'
keywords:
  - 'custom columns'
  - 'custom fields'
  - 'talent pool tags'
  - 'person owner'
  - 'do not contact'
  - 'people endpoint'
sidebar:
  order: 13
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for columns and people, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

## Search the talent pool

```http
GET /api/v1/public/people
```

Needs `people:read` and `candidates:read`, and someone who may manage the talent pool. Everyone any position has mapped, most recently active first; every filter sent must hold. A person's positions list only those the caller may open.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `q` | query | string | no | Text their name, title or company contains |
| `title` | query | string | no | Text their title contains |
| `company` | query | string | no | Text their employer's name contains |
| `country` | query | string | no | The country they live in |
| `tagId` | query | string (uuid) | no | A tag they hold, by its id |
| `ownedByMe` | query | boolean (default false) | no | true for only the people the caller owns |
| `page` | query | integer (int32) | no | The page, from 0 |
| `size` | query | integer (int32) | no | Rows per page, 1 to 100; 25 when left out |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | A page of people | [PersonPage](/docs/developers/api-objects#personpage) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List who may own a person

```http
GET /api/v1/public/people/owners
```

Needs `people:read`, and someone who may manage the talent pool. The workspace's staff; a `userId` here is a person's `ownerUserId`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The staff members, by name | [Colleagues](/docs/developers/api-objects#colleagues) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List the workspace's tags

```http
GET /api/v1/public/people/tags
```

Needs `people:read`, and someone who may manage the talent pool. Retired tags are listed and marked: still held, never given again.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The tags | [Tags](/docs/developers/api-objects#tags) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Mark a person do not contact

```http
PUT /api/v1/public/people/{personId}/do-not-contact
```

Needs `people:write`. Nobody in the workspace may then approach them, on any position. The mark is set here and never cleared: clearing it reopens contact, so it is done on screen.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `personId` | path | string (uuid) | yes | The person's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [DoNotContact](/docs/developers/api-objects#donotcontact)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The person's standing now | [PersonStanding](/docs/developers/api-objects#personstanding) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Give a person an owner

```http
PUT /api/v1/public/people/{personId}/owner
```

Needs `people:write`. The owner is a staff member of the workspace; `null` leaves the person unowned.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `personId` | path | string (uuid) | yes | The person's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [PersonOwner](/docs/developers/api-objects#personowner)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The person's standing now | [PersonStanding](/docs/developers/api-objects#personstanding) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Tag a person

```http
PUT /api/v1/public/people/{personId}/tags/{tagId}
```

Needs `people:write`. The person is an executive's `personId`. Tagging twice leaves one tag.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `personId` | path | string (uuid) | yes | The person's id |
| `tagId` | path | string (uuid) | yes | The tag's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The tags the person now holds | [PersonTags](/docs/developers/api-objects#persontags) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Take a tag off a person

```http
DELETE /api/v1/public/people/{personId}/tags/{tagId}
```

Needs `people:write`. Untagging a person who does not hold the tag changes nothing.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `personId` | path | string (uuid) | yes | The person's id |
| `tagId` | path | string (uuid) | yes | The tag's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The tags the person now holds | [PersonTags](/docs/developers/api-objects#persontags) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), a tag that is retired (VALIDATION_FAILED), an owner who is not staff (PERSON_OWNER_NOT_STAFF), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not manage the talent pool (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such person or tag in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Set an executive's column values

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/fields
```

Needs `candidates:write`. Sets the named columns and keeps every other; an empty string or null clears one. Answers which keys were set and cleared, never the values.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [FieldValues](/docs/developers/api-objects#fieldvalues)

| Answer | When | Body |
| --- | --- | --- |
| 200 | What was set and cleared | [FieldsSet](/docs/developers/api-objects#fieldsset) |
| 400 | A key the position does not define, or a value its column's type refuses (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List a position's own columns

```http
GET /api/v1/public/projects/{projectId}/columns
```

Needs `projects:read`. The keys a company's or an executive's value is set under, with each one's type.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The position's columns | [Columns](/docs/developers/api-objects#columns) |
| 400 | A key the position does not define, or a value its column's type refuses (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Add a column to a position

```http
POST /api/v1/public/projects/{projectId}/columns
```

Needs `projects:write`. Adds a column to the position's companies or its executives, as the grid's own Add column does. Its `key` is made from the label and is what values are set under.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewColumn](/docs/developers/api-objects#newcolumn)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The column | [Column](/docs/developers/api-objects#column) |
| 400 | A key the position does not define, or a value its column's type refuses (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | The position already has a column of that name (CUSTOM_COLUMN_NAME_TAKEN), or as many as it can hold (CUSTOM_COLUMN_LIMIT_REACHED) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Set a company's column values

```http
PUT /api/v1/public/projects/{projectId}/companies/{companyId}/fields
```

Needs `companies:write`. Sets the named columns and keeps every other; an empty string or null clears one. Answers which keys were set and cleared, never the values.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [FieldValues](/docs/developers/api-objects#fieldvalues)

| Answer | When | Body |
| --- | --- | --- |
| 200 | What was set and cleared | [FieldsSet](/docs/developers/api-objects#fieldsset) |
| 400 | A key the position does not define, or a value its column's type refuses (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the caller may not work the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, company or executive in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
