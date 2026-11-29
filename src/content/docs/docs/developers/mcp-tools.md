---
title: MCP tools
description: Every tool the Uncava MCP server offers an AI app, what each reads or changes, and the scope it needs, with the rules for changes.
keywords:
  - tools/list
  - tool list
  - read-only tools
  - write tools
  - uncava_search_positions
  - AI agent
sidebar:
  order: 15
lastUpdated: 2026-11-29
---

Every tool's name starts with `uncava_`. Each returns structured content matching its declared output schema, with the same JSON as text for clients that read only text. A failure is always one plain sentence the model can act on.

## Tools that read

All of these are marked read-only and idempotent.

| Tool                          | Reads                                                                                                                                                                              | Needs                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `uncava_whoami`               | The connection itself: its workspace and scopes. Call it to check a connection works                                                                                               | nothing                                                   |
| `uncava_search_positions`     | The positions you can read, newest first, optionally by role title. **Start here:** every other tool takes a `positionId` from it                                                  | `projects:read`                                           |
| `uncava_get_position`         | One position: role, client, type, stage, dates and counts                                                                                                                          | `projects:read`                                           |
| `uncava_get_position_summary` | Companies at each stage, executives at each status, how many companies have someone mapped, and the dates                                                                          | `projects:read`                                           |
| `uncava_list_companies`       | A position's companies at one stage                                                                                                                                                | `companies:read`                                          |
| `uncava_get_company`          | One company of a position, with the executives mapped at it                                                                                                                        | `companies:read` (executives also need `candidates:read`) |
| `uncava_list_candidates`      | A position's executives, optionally at one status or one company                                                                                                                   | `candidates:read`                                         |
| `uncava_search_candidates`    | Executives whose name, title or employer contains some text                                                                                                                        | `candidates:read`                                         |
| `uncava_get_candidate`        | One executive: profile, career, education and background                                                                                                                           | `candidates:read`                                         |
| `uncava_search_market`        | Market companies by name, each with the stage the position already holds it at                                                                                                     | `companies:read`                                          |
| `uncava_list_tasks`           | An executive's tasks: open ones soonest due first, then the latest done                                                                                                            | `tasks:read`                                              |
| `uncava_list_documents`       | The documents filed on an executive: file names, types and sizes, never their contents                                                                                             | `documents:read`                                          |
| `uncava_list_columns`         | A position's own columns: each key and its type                                                                                                                                    | `projects:read`                                           |
| `uncava_list_tags`            | The workspace's talent-pool tags                                                                                                                                                   | `people:read`                                             |
| `uncava_list_company_notes`   | The notes the team keeps on a company, pinned first                                                                                                                                | `notes:read` and `companies:read`                         |
| `uncava_list_executive_notes` | The notes on an executive, about this position and every position                                                                                                                  | `notes:read` and `candidates:read`                        |
| `uncava_get_universe`         | A whole stage in one call: every company with its executives                                                                                                                       | `companies:read` and `candidates:read`                    |
| `uncava_link_to_screen`       | A link to the screen in Uncava for what no tool does: sending an email, booking a call, finding a contact, removing an executive, enrolling in a sequence, importing a spreadsheet | `projects:read`                                           |

## Tools that change data

These are listed only where changes through AI apps are on for the deployment, and they work only once a workspace admin turns on **Changes through AI apps** in Settings → **API keys**.

| Tool                              | Changes                                                                                 | Needs              |
| --------------------------------- | --------------------------------------------------------------------------------------- | ------------------ |
| `uncava_create_position`          | Opens a position with its title and client; you lead it                                 | `projects:write`   |
| `uncava_set_position_target_date` | Sets or clears a position's target date                                                 | `projects:write`   |
| `uncava_add_companies`            | Files market companies into a position at one stage, by ids from `uncava_search_market` | `companies:write`  |
| `uncava_move_company_stage`       | A company's stage, with its executives left at the old stage                            | `companies:write`  |
| `uncava_set_company_fields`       | Values in a position's own columns for a company                                        | `companies:write`  |
| `uncava_add_candidate`            | Adds an executive to a position, as the Add form does                                   | `candidates:write` |
| `uncava_change_candidate_status`  | An executive's status, with a reason and note where the status asks for them            | `candidates:write` |
| `uncava_move_candidate_stage`     | One executive's stage, on their own                                                     | `candidates:write` |
| `uncava_set_executive_fields`     | Values in a position's own columns for an executive                                     | `candidates:write` |
| `uncava_create_task`              | Plans a task on an executive for someone on the team                                    | `tasks:write`      |
| `uncava_change_task_status`       | Marks a task done, or open again                                                        | `tasks:write`      |
| `uncava_tag_person`               | Gives a person in the talent pool one of the workspace's tags                           | `people:write`     |
| `uncava_untag_person`             | Takes a tag off a person                                                                | `people:write`     |
| `uncava_add_company_note`         | Adds a note on a company, as you                                                        | `notes:write`      |
| `uncava_add_executive_note`       | Adds a note on an executive, as you                                                     | `notes:write`      |

- **Keys only, for now.** The OAuth consent screen offers reads alone. To let an app change data, connect it with a key that holds `mcp:use` and the write scope.
- **A workspace key makes no person's change.** Opening a position, changing a task, adding a note and tagging people are a person's to do. These tools refuse a workspace key; use a personal key.
- **Never more than you could do.** Each change is checked against your access to the position on every call, and lands in the record's history as yours.
- **Retries are safe.** Tools that add something take an `idempotency_key`: a new UUID for each add, reused on a retry, so nothing is added twice.
- **Clients can ask first.** These tools are marked `readOnlyHint: false`, so an app that asks before a change asks before these. The ones that set a value are also marked `destructiveHint: true` and `idempotentHint: true`.
- **No removals.** Removing an executive needs a confirmation from a person, never from the model. Use the API's [versioned removal](/docs/developers/writes-and-retries#remove-with-the-version-you-read-etag-and-if-match) or the screen.

The full input and output schema of every tool is in the server's `tools/list` answer.

Next: [MCP security](/docs/developers/mcp-security).
