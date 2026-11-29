---
title: 'API reference: columns and tags'
description: 'Every Uncava API route for a position’s own columns and the talent pool’s tags: listing them and setting values, with parameters and answers.'
keywords:
  - 'custom columns'
  - 'custom fields'
  - 'talent pool tags'
  - 'people endpoint'
sidebar:
  order: 12
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for columns and tags, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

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
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), or a tag that is retired (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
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
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), or a tag that is retired (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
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
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), or a tag that is retired (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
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
