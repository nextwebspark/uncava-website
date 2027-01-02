---
title: 'API reference: companies'
description: 'Every Uncava API route for a position’s companies and the market: listing, reading, adding, moving stage, and the companies to leave out.'
keywords:
  - 'companies endpoint'
  - 'market search'
  - 'stage'
  - 'exclusions'
  - 'GET /companies'
sidebar:
  order: 9
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for companies, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

## List a position's companies

```http
GET /api/v1/public/projects/{projectId}/companies
```

Needs `companies:read`. One stage at a time, newest first.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `stage` | query | `inUniverse`, `shortlisted`, `declined` (default inUniverse) | no | The stage to read |
| `page` | query | integer (default 0, min 0) | no | Page number, from 0 |
| `size` | query | integer (default 25, min 1, max 100) | no | Rows per page |

| Answer | When | Body |
| --- | --- | --- |
| 200 | One page of the stage | [CompanyPage](/docs/developers/api-objects#companypage) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Add market companies to a position

```http
POST /api/v1/public/projects/{projectId}/companies
```

Needs `companies:write`. Files up to 100 companies from the market search at one stage, as ticking them on Strategy does. One the position already holds, one gone from the market and one the workspace put off-limits are skipped and counted, never refiled. Send an `Idempotency-Key` so a retry files nothing twice.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this add, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewCompanies](/docs/developers/api-objects#newcompanies)

| Answer | When | Body |
| --- | --- | --- |
| 201 | How many were added and skipped | JSON |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | A request with this Idempotency-Key is still running (IDEMPOTENCY_IN_PROGRESS) | [Problem](/docs/developers/api-objects#problem) |
| 422 | This Idempotency-Key was used for a different request (IDEMPOTENCY_KEY_REUSED) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Get one of a position's companies, with its executives

```http
GET /api/v1/public/projects/{projectId}/companies/{companyId}
```

Needs `companies:read`. `executives` is that company's executives a page at a time, filled only with `candidates:read`; their `contacts` and `compensation` follow the candidates route.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |
| `page` | query | integer (default 0, min 0) | no | Page of executives, from 0 |
| `size` | query | integer (default 25, min 1, max 100) | no | Executives per page |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The company | [CompanyDetail](/docs/developers/api-objects#companydetail) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, or no such company on it (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Move a company to another stage

```http
PUT /api/v1/public/projects/{projectId}/companies/{companyId}/stage
```

Needs `companies:write`. The executives still at the company's old stage move with it, as a drag on the Companies board does; anyone moved on their own stays put.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `companyId` | path | string (uuid) | yes | The company's id within the position |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [StageChange](/docs/developers/api-objects#stagechange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The company at its new stage | [Company](/docs/developers/api-objects#company) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Read the companies to leave out of a position

```http
GET /api/v1/public/projects/{projectId}/exclusions
```

Needs `companies:read`, and for a personal key a seat that works the position. Its off-limits list, and the companies it declined, up to 500 in name order. For more, page through the companies route at stage `declined` and keep the rows whose own `stage` is `declined`: it also lists companies still in play that have a declined executive.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The companies to leave out | [Exclusions](/docs/developers/api-objects#exclusions) |
| 400 | A parameter is out of range or not one of its values (VALIDATION_FAILED), or a universe too large for one call (PUBLIC_API_UNIVERSE_TOO_LARGE) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Put companies off limits, or take them off the list

```http
PATCH /api/v1/public/projects/{projectId}/exclusions
```

Needs `companies:write` and the right to edit the position. Adds to and takes from the position's off-limits list by market id, keeping the rest. A declined company is brought back by moving its stage instead. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [ExclusionsChange](/docs/developers/api-objects#exclusionschange)

| Answer | When | Body |
| --- | --- | --- |
| 200 | The companies to leave out, as they now stand | [Exclusions](/docs/developers/api-objects#exclusions) |
| 400 | A field is missing, out of range or not one of its values (VALIDATION_FAILED), or the body names a field this route does not take | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the write scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), or the key's owner may not change this position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position or record in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Search the market for a position's companies

```http
GET /api/v1/public/projects/{projectId}/market/companies
```

Needs `companies:read`. The companies of the market (the universe a position draws from) whose name matches, best match first, each with the stage this position already holds it at, or null. Pass a company's `apolloAccountId` to the add route to file it.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `q` | query | string | yes | At least two characters of the company's name |
| `limit` | query | integer (default 10, min 1, max 25) | no | How many to answer |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The matching companies | [MarketCompanies](/docs/developers/api-objects#marketcompanies) |
| 400 | The query is too long (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks `companies:read` (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List the industries and countries of the market

```http
GET /api/v1/public/projects/{projectId}/market/filters
```

Needs `companies:read`, and someone who may work the position. The names a market search takes, each with how many companies carry it.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The industries by sector, and the countries | [MarketFilters](/docs/developers/api-objects#marketfilters) |
| 400 | The query is too long (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks `companies:read` (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## Search the market by country, industry and size

```http
GET /api/v1/public/projects/{projectId}/market/search
```

Needs `companies:read`, and someone who may work the position. Name at least one filter; every one named must hold. The 25 largest matches are answered with the number in all, so narrow rather than page. Spell countries and industries as the market's filters do; `unrecognised` lists any that matched no name.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `country` | query | string list | no | A head-office country; repeat it for up to 5 |
| `industry` | query | string list | no | An industry; repeat it for up to 5 |
| `projectId` | path | string (uuid) | yes | The position's id |
| `q` | query | string | no | Text the company's description or keywords contain |
| `minEmployees` | query | integer (int64) | no | The fewest people it employs |
| `maxEmployees` | query | integer (int64) | no | The most people it employs |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The largest matching companies, and how many match | [MarketMatches](/docs/developers/api-objects#marketmatches) |
| 400 | The query is too long (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks `companies:read` (API_KEY_SCOPE_MISSING), or its owner has no seat on the position (FORBIDDEN) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
