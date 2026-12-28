---
title: API quickstart
description: Make an Uncava API key, check it works, then read your positions, their companies and their executives in five requests.
keywords:
  - getting started
  - first request
  - curl
  - API key
  - REST API
sidebar:
  order: 2
lastUpdated: 2026-12-28
---

This page takes you from no key to reading a whole stage of a position in about five minutes. You need a terminal with `curl`.

:::note[Before you start]
Any staff member can make a personal key. Only a workspace admin can make a workspace key. A hiring manager or client contact cannot make keys.
:::

## Steps

1. **Make a key**
   In Uncava, open Settings → **API keys** and press **Create key**. Name it after the tool that will use it, tick **projects:read**, **companies:read** and **candidates:read**, choose when it expires, then press **Create key**.
2. **Copy it once**
   The key is shown once. Copy it and press **I've copied it**. Uncava keeps only a fingerprint, so a lost key cannot be shown again: revoke it and make another.
3. **Keep it out of your code**
   Put it in an environment variable rather than in a file you might commit.

   ```bash
   export UNCAVA_API_KEY=uncava_pat_...
   BASE=https://beta.uncava.com/api/v1/public
   ```

4. **Check the key works**
   `/me` needs no permission and describes the key: its workspace, its scopes and when it expires.

   ```bash
   curl -s "$BASE/me" -H "Authorization: Bearer $UNCAVA_API_KEY"
   ```

5. **List your positions**
   A personal key sees the positions you can open in Uncava. A workspace key sees every position.

   ```bash
   curl -s "$BASE/projects?size=25" -H "Authorization: Bearer $UNCAVA_API_KEY"
   ```

   Positions are called projects in the API. Copy an `id` from the answer.

6. **See where a position stands**
   The summary counts companies at each stage and executives at each status.

   ```bash
   PROJECT_ID=...   # an id from the previous answer
   curl -s "$BASE/projects/$PROJECT_ID/summary" -H "Authorization: Bearer $UNCAVA_API_KEY"
   ```

7. **Read a whole stage**
   The universe route answers every company at one stage, each with the executives mapped at it.

   ```bash
   curl -s "$BASE/projects/$PROJECT_ID/universe?stage=inUniverse" \
     -H "Authorization: Bearer $UNCAVA_API_KEY"
   ```

## More reads

```bash
# A position's companies at one stage, a page at a time
curl -s "$BASE/projects/$PROJECT_ID/companies?stage=shortlisted&page=0&size=100" \
  -H "Authorization: Bearer $UNCAVA_API_KEY"

# Its executives at one status, or at one company
curl -s "$BASE/projects/$PROJECT_ID/candidates?status=contacted" -H "Authorization: Bearer $UNCAVA_API_KEY"
curl -s "$BASE/projects/$PROJECT_ID/candidates?companyId=$COMPANY_ID" -H "Authorization: Bearer $UNCAVA_API_KEY"

# What the position is for, and the companies to leave out
curl -s "$BASE/projects/$PROJECT_ID/brief" -H "Authorization: Bearer $UNCAVA_API_KEY"
curl -s "$BASE/projects/$PROJECT_ID/exclusions" -H "Authorization: Bearer $UNCAVA_API_KEY"

# Executives whose name, title or employer mentions "CFO"
curl -s "$BASE/projects/$PROJECT_ID/candidates?q=CFO" -H "Authorization: Bearer $UNCAVA_API_KEY"
```

- **Stages** are `inUniverse` (the default), `shortlisted` and `declined`.
- **Statuses** are the keys of your workspace's own pipeline, such as `identified`, `contacted`, `engaged` and `interested`. The summary lists every one, with its count.
- **Words differ from the screens.** The API says project where the screens say position, and candidate for an executive on a position.

## Hand a person to the right screen

Some work stays on screen: sending an email, finding a contact, enrolling in a sequence and importing a spreadsheet. `GET /projects/{projectId}/links` answers the address of the screen where a person does it.

```bash
curl -s "$BASE/projects/$PROJECT_ID/links?action=send_email&candidateId=$CANDIDATE_ID" \
  -H "Authorization: Bearer $UNCAVA_API_KEY"
```

| `action`             | Also send     | Opens                                            |
| -------------------- | ------------- | ------------------------------------------------ |
| `open_position`      |               | The position                                     |
| `open_executive`     | `candidateId` | The executive's record                           |
| `open_company`       | `companyId`   | The company, at its stage                        |
| `send_email`         | `candidateId` | The executive's outreach, to write and send from |
| `book_meeting`       | `candidateId` | The executive's meetings, to book a call         |
| `find_contact`       | `candidateId` | The executive's contact details                  |
| `remove_executive`   | `candidateId` | The executive's record, which removes them       |
| `enrol_in_sequence`  |               | The position's sequences                         |
| `import_spreadsheet` |               | The import, on the position's universe           |

A link carries no token. Whoever opens it signs in as themselves, and the screen's own permissions apply.

## Generate a client

The [OpenAPI document](/docs/developers/openapi.json) is complete enough to generate a typed client in most languages, for example:

```bash
npx @openapitools/openapi-generator-cli generate \
  -i https://uncava.com/docs/developers/openapi.json -g typescript-fetch -o uncava-client
```

Next: [Authentication and API keys](/docs/developers/authentication), or browse every route in the [API reference](/docs/developers/api-positions).
