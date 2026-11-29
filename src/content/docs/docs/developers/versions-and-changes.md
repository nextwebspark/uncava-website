---
title: Versions and changes
description: How the Uncava API is versioned, what counts as a breaking change, and the log of changes to the API, the MCP server and webhooks.
keywords:
  - versioning
  - changelog
  - breaking changes
  - deprecation
  - v1
sidebar:
  order: 7
lastUpdated: 2026-11-29
---

## Versions

The API's version is in its path: `/api/v1/public`. There is one version today, `v1`.

The [OpenAPI document](/docs/developers/openapi.json) is generated from the running code, and a test fails our build if the two ever differ. What the document says is what the API does.

- **Additions are not breaking.** New routes, new optional fields and new error codes can appear in `v1`. Ignore fields you do not know, and treat an unknown `code` as a general failure.
- **Breaking changes** would come as a new version in the path. Our notice period and deprecation policy are [to be confirmed].

## Change log

| Date                   | What changed                                                                                                                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| November 2026          | `notes:read` and `notes:write`: keys can read and add notes. Keys made earlier send no notes                                 |
| [date to be confirmed] | Webhooks: `candidate.status_changed`, `candidate.added`, `candidate.removed`, `company.stage_changed` and `position.created` |
| [date to be confirmed] | MCP server with OAuth sign-in, and the `mcp:use` scope for keys                                                              |
| [date to be confirmed] | Writes: positions, companies, executives, tasks, documents, column values and tags, behind the workspace switch              |
| [date to be confirmed] | `v1`: reads of positions, companies and executives                                                                           |

Next: browse every route in the [API reference](/docs/developers/api-positions).
