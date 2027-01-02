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
lastUpdated: 2027-01-02
---

## Versions

The API's version is in its path: `/api/v1/public`. There is one version today, `v1`.

The [OpenAPI document](/docs/developers/openapi.json) is generated from the running code, and a test fails our build if the two ever differ. What the document says is what the API does.

- **Additions are not breaking.** New routes, new optional fields and new error codes can appear in `v1`. Ignore fields you do not know, and treat an unknown `code` as a general failure.
- **Breaking changes** would come as a new version in the path. Our notice period and deprecation policy are [to be confirmed].

## Change log

| Date                   | What changed                                                                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| January 2027           | New reads: your own tasks and today's calls, the talent pool, the market by country, industry and size, a position's report and activity, statuses and client records |
| January 2027           | New changes: an executive's details, another exit reason, a position's brief and off-limits list, and adding a column                                                 |
| January 2027           | Keys and AI apps that already hold both `people:read` and `candidates:read` can search the talent pool                                                                |
| January 2027           | AI apps can ask how something is done in Uncava with `uncava_get_help`                                                                                                |
| December 2026          | AI apps connected with OAuth can change data, once an admin allows it and the person ticks each change. Apps connected earlier only read until connected again        |
| December 2026          | `meetings:read` and `meetings:write`: an executive's meetings, free times, and booking, moving and cancelling calls                                                   |
| December 2026          | New reads: a position's brief, the companies to leave out, exit reasons, who a task can go to and who may own a person                                                |
| December 2026          | New changes: rewriting and pinning notes, changing and cancelling tasks, a person's owner, do not contact, and putting people on a position                           |
| November 2026          | `notes:read` and `notes:write`: keys can read and add notes. Keys made earlier send no notes                                                                          |
| [date to be confirmed] | Webhooks: `candidate.status_changed`, `candidate.added`, `candidate.removed`, `company.stage_changed` and `position.created`                                          |
| [date to be confirmed] | MCP server with OAuth sign-in, and the `mcp:use` scope for keys                                                                                                       |
| [date to be confirmed] | Writes: positions, companies, executives, tasks, documents, column values and tags, behind the workspace switch                                                       |
| [date to be confirmed] | `v1`: reads of positions, companies and executives                                                                                                                    |

Next: browse every route in the [API reference](/docs/developers/api-positions).
