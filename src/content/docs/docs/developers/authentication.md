---
title: Authentication and API keys
description: Personal and workspace API keys, the scopes that decide what a key reads and changes, expiry, acting for a colleague, and keeping keys safe.
keywords:
  - API key
  - bearer token
  - scopes
  - permissions
  - workspace key
  - service account
  - Uncava-On-Behalf-Of
sidebar:
  order: 3
lastUpdated: 2027-01-02
---

Every API request carries a key in the `Authorization` header:

```http
Authorization: Bearer uncava_pat_...
```

A missing, malformed, unknown, revoked or expired key answers `401 API_KEY_INVALID`. So does a personal key whose owner has lost access.

## Two kinds of key

| Kind      | Prefix        | Who makes it     | What it reaches                                                                                                                                                |
| --------- | ------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal  | `uncava_pat_` | Any staff member | Only the positions its owner can open, checked on every request. It stops working when its owner leaves the workspace.                                         |
| Workspace | `uncava_svc_` | Admins only      | Every position in the workspace. It keeps working when its maker leaves, and what it changes is recorded against its own service account, named after the key. |

A key is its prefix followed by 49 letters and digits. Make one key per tool, so you can revoke one without breaking the others.

## Scopes

A key carries the scopes ticked when it was made. A request outside them answers `403 API_KEY_SCOPE_MISSING`, with the missing scope in `requiredScope`. Ticking a write scope ticks its read scope too.

| Scope                          | Allows                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `projects:read`                | Positions: title, brief, client, stage, type, dates and counts, and their own columns                                               |
| `projects:write`               | Opens positions, sets their target date, changes their brief and adds columns                                                       |
| `companies:read`               | Each position's companies, those to leave out, and searching the market for more                                                    |
| `companies:write`              | Adds market companies to a position, keeps its off-limits list, moves a company's stage and sets its column values                  |
| `candidates:read`              | Each position's executives: profile, company and status, and the reasons they may leave for                                         |
| `candidates:write`             | Adds executives, changes their details, status and stage, sets their column values and removes them from a position                 |
| `candidates.contacts:read`     | Fills an executive's `contacts` (emails and phones). Personal data                                                                  |
| `candidates.compensation:read` | Fills an executive's `compensation` (their package, personal data) and the pay in a position's brief                                |
| `candidates.demographics:read` | Fills an executive's `gender` and `nationality`. Personal data                                                                      |
| `tasks:read`                   | The tasks on a position's executives, your own across positions, and who a task can go to                                           |
| `tasks:write`                  | Plans, changes and cancels tasks, and marks them done or open again                                                                 |
| `documents:read`               | The documents on a position's executives, and their files. Personal data                                                            |
| `documents:write`              | Files documents on executives                                                                                                       |
| `notes:read`                   | The notes the team keeps on companies and executives. Personal data                                                                 |
| `notes:write`                  | Adds, rewrites and pins notes on companies and executives                                                                           |
| `people:read`                  | The workspace's talent-pool tags, and the staff who may own a person. With `candidates:read`, the people themselves                 |
| `people:write`                 | Tags people in the talent pool, gives them an owner and marks them do not contact; with `candidates:write`, puts them on a position |
| `meetings:read`                | An executive's meetings, today's calls and the free times on your own calendar                                                      |
| `meetings:write`               | Books, moves and cancels calls from your own calendar. The executive receives the invite                                            |
| `mcp:use`                      | Lets the key open the [MCP server](/docs/developers/mcp-connect). Shown as **AI access**. It reads nothing by itself                |

- **Personal data is never implied.** Without its scope, `contacts`, `compensation`, `gender` or `nationality` comes back as `null`. The field is never left out, so your code can tell "not allowed" from "does not exist".
- **Notes and documents need their own scope.** No other scope brings them.
- **Writes also need the workspace's permission.** See [Writes and retries](/docs/developers/writes-and-retries).

## Expiry

Every key expires after 30, 90, 180 or 365 days, chosen when it is made. Each person may hold up to 10 live keys. Make the replacement before the old key expires, then revoke the old one.

## Acting for a colleague

A workspace key that syncs a change someone made elsewhere can name them:

```http
Uncava-On-Behalf-Of: <their user id>
```

The change is then theirs in the executive's history, and it is checked against their own access to the position. The header can only narrow what the key may do.

- It must name an active staff member; anything else is `400 API_KEY_ON_BEHALF_OF_INVALID`.
- A personal key may not send it.
- Reads ignore it, apart from the lists a change is prepared from: tags, person owners, free times, exit reasons and who a task can go to.
- Some work is a person's to do, so a workspace key must send the header, or the answer is `400 API_KEY_ON_BEHALF_OF_REQUIRED`:
  - opening a position
  - changing or cancelling a task, though not planning one
  - adding, rewriting or pinning a note
  - tagging people, giving them an owner, marking them do not contact or putting them on a position, and listing tags or owners
  - finding free times, and booking, moving or cancelling a call
- The MCP server has no such header, so its tools for this work refuse a workspace key. Use a personal key there.

## Revoke a key

In Settings → **API keys**, press **Revoke** on the key. Anything using it stops at its next request. You can revoke your own keys; an admin can revoke anyone's.

## Keep keys safe

- Keep keys in environment variables or a secrets manager, never in source control.
- Give each key only the scopes its tool needs, and the shortest expiry that works.
- To catch a key committed by mistake, add a secret-scanning pattern to your code host. In GitHub this is under _Settings → Code security → Secret scanning → Custom patterns_:

  ```text
  uncava_(pat|svc)_[0-9A-Za-z]{49}
  ```

Next: [Errors](/docs/developers/errors).
