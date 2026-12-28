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
  order: 16
lastUpdated: 2026-12-28
---

Every tool's name starts with `uncava_`. Each returns structured content matching its declared output schema, with the same JSON as text for clients that read only text. A failure is always one plain sentence the model can act on.

## Tools that read

All of these are marked read-only and idempotent.

| Tool                          | Reads                                                                                                                                                              | Needs                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `uncava_whoami`               | The connection itself: its workspace and scopes. Call it to check a connection works                                                                               | nothing                                                                     |
| `uncava_search_positions`     | The positions you can read, newest first, optionally by role title. **Start here:** every other tool takes a `positionId` from it                                  | `projects:read`                                                             |
| `uncava_get_position`         | One position: role, client, type, stage, dates and counts                                                                                                          | `projects:read`                                                             |
| `uncava_get_position_summary` | Companies at each stage, executives at each status, how many companies have someone mapped, and the dates                                                          | `projects:read`                                                             |
| `uncava_get_brief`            | What a position is for: the role, its level, place, reporting line and responsibilities, why the search exists, and what executives are assessed on                | `projects:read` (the pay offered also needs `candidates.compensation:read`) |
| `uncava_get_hiring_context`   | Who is hiring: the client, the business unit or your own firm, with its sectors, competitors and geographies                                                       | `projects:read`                                                             |
| `uncava_get_exclusions`       | The companies to leave out: the position's off-limits list and those it declined                                                                                   | `companies:read`                                                            |
| `uncava_list_companies`       | A position's companies at one stage                                                                                                                                | `companies:read`                                                            |
| `uncava_get_company`          | One company of a position, with the executives mapped at it                                                                                                        | `companies:read` (executives also need `candidates:read`)                   |
| `uncava_list_candidates`      | A position's executives, optionally at one status or one company                                                                                                   | `candidates:read`                                                           |
| `uncava_search_candidates`    | Executives whose name, title or employer contains some text                                                                                                        | `candidates:read`                                                           |
| `uncava_get_candidate`        | One executive: profile, career, education and background                                                                                                           | `candidates:read`                                                           |
| `uncava_search_market`        | Market companies by name, each with the stage the position already holds it at                                                                                     | `companies:read`                                                            |
| `uncava_list_exit_reasons`    | The workspace's reasons for an executive leaving the process: the `reasonId` a status change takes, the statuses each is offered at, and whether it needs a note   | `candidates:read`                                                           |
| `uncava_list_tasks`           | An executive's tasks: open ones soonest due first, then the latest done                                                                                            | `tasks:read`                                                                |
| `uncava_list_task_assignees`  | The people a position's tasks can go to: the `assigneeUserId` a task takes, with you marked                                                                        | `tasks:read`                                                                |
| `uncava_list_meetings`        | An executive's meetings on the team's calendars, coming then past, and whether you may move each                                                                   | `meetings:read`                                                             |
| `uncava_find_meeting_slots`   | The free times inside your working hours on your own connected calendar, over 1 to 7 days                                                                          | `meetings:read`                                                             |
| `uncava_list_documents`       | The documents filed on an executive: file names, types and sizes, never their contents                                                                             | `documents:read`                                                            |
| `uncava_list_columns`         | A position's own columns: each key and its type                                                                                                                    | `projects:read`                                                             |
| `uncava_list_tags`            | The workspace's talent-pool tags                                                                                                                                   | `people:read`                                                               |
| `uncava_list_person_owners`   | The staff members who may own a person in the talent pool: the `ownerUserId` an owner is set by, with you marked                                                   | `people:read`                                                               |
| `uncava_list_company_notes`   | The notes the team keeps on a company, pinned first                                                                                                                | `notes:read` and `companies:read`                                           |
| `uncava_list_executive_notes` | The notes on an executive, about this position and every position                                                                                                  | `notes:read` and `candidates:read`                                          |
| `uncava_get_universe`         | A whole stage in one call: every company with its executives                                                                                                       | `companies:read` and `candidates:read`                                      |
| `uncava_link_to_screen`       | A link to the screen in Uncava for what no tool does: sending an email, finding a contact, removing an executive, enrolling in a sequence, importing a spreadsheet | `projects:read`                                                             |

## Tools that change data

These are listed where changes through AI apps are on for the deployment. They work only once a workspace admin turns on **Changes through AI apps** in Settings → **API keys**, and you ticked the change when you connected the app.

| Tool                              | Changes                                                                                                                      | Needs                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `uncava_create_position`          | Opens a position with its title and client; you lead it                                                                      | `projects:write`                      |
| `uncava_set_position_target_date` | Sets or clears a position's target date, for its lead or an admin                                                            | `projects:write`                      |
| `uncava_add_companies`            | Files market companies into a position at one stage, by ids from `uncava_search_market`                                      | `companies:write`                     |
| `uncava_move_company_stage`       | A company's stage. Its executives still at the old stage move with it                                                        | `companies:write`                     |
| `uncava_set_company_fields`       | Values in a position's own columns for a company                                                                             | `companies:write`                     |
| `uncava_add_candidate`            | Adds an executive to a position, as the Add form does                                                                        | `candidates:write`                    |
| `uncava_change_candidate_status`  | An executive's status, with a reason from `uncava_list_exit_reasons` and a note where the status asks for them               | `candidates:write`                    |
| `uncava_move_candidate_stage`     | One executive's stage, on their own                                                                                          | `candidates:write`                    |
| `uncava_set_executive_fields`     | Values in a position's own columns for an executive                                                                          | `candidates:write`                    |
| `uncava_create_task`              | Plans a task on an executive for someone from `uncava_list_task_assignees`                                                   | `tasks:write`                         |
| `uncava_update_task`              | A task's title, kind, assignee, due time or detail; what is not sent is kept                                                 | `tasks:write`                         |
| `uncava_change_task_status`       | Marks a task done, or open again                                                                                             | `tasks:write`                         |
| `uncava_cancel_task`              | Cancels a task; it stays in the executive's history, marked cancelled                                                        | `tasks:write`                         |
| `uncava_book_meeting`             | Books a call from your own calendar. The executive gets the invite at once, at an address on file, and moves to Engaged      | `meetings:write`                      |
| `uncava_reschedule_meeting`       | Moves a call booked in Uncava on your own calendar; the executive receives the update                                        | `meetings:write`                      |
| `uncava_cancel_meeting`           | Cancels a call booked in Uncava on your own calendar; the executive is told                                                  | `meetings:write`                      |
| `uncava_add_company_note`         | Adds a note on a company, as you                                                                                             | `notes:write`                         |
| `uncava_add_executive_note`       | Adds a note on an executive, as you                                                                                          | `notes:write`                         |
| `uncava_revise_company_note`      | Replaces a company note's text. Its author, or an admin                                                                      | `notes:write`                         |
| `uncava_revise_executive_note`    | Replaces an executive note's text. Its author, or an admin                                                                   | `notes:write`                         |
| `uncava_pin_company_note`         | Pins a company note to the top of its notes, or unpins it                                                                    | `notes:write`                         |
| `uncava_pin_executive_note`       | Pins an executive note to the top of its notes, or unpins it                                                                 | `notes:write`                         |
| `uncava_tag_person`               | Gives a person in the talent pool one of the workspace's tags                                                                | `people:write`                        |
| `uncava_untag_person`             | Takes a tag off a person                                                                                                     | `people:write`                        |
| `uncava_assign_person_owner`      | Makes a staff member from `uncava_list_person_owners` a person's owner, or leaves them unowned                               | `people:write`                        |
| `uncava_mark_do_not_contact`      | Marks a person do not contact on every position. Clearing the mark is done on screen                                         | `people:write`                        |
| `uncava_add_people_to_position`   | Puts up to 100 people of the talent pool on a position. Those already on it, suppressed or restricted are counted, not added | `people:write` and `candidates:write` |

- **You tick each change.** The consent screen draws a **Change** box beside each subject's **Read**, every one unticked. A key needs `mcp:use` and the write scope.
- **Asked for later.** An OAuth connection that calls a change it was not granted gets `403 insufficient_scope` naming the scope, so the app can ask you for it. While the workspace takes no changes from AI apps, the tool's own answer says so instead.
- **Never more than you could do.** Each change is checked against your access to the position on every call, and lands in the record's history as yours.
- **A workspace key makes no person's change.** It can add companies and executives, change their status, stage and columns, and plan a task. The other tools here refuse it, as do the lists of tags and of person owners and the free times on a calendar. Use a personal key for them.
- **Leaving the process needs a reason.** A status such as not interested takes a `reasonId` from `uncava_list_exit_reasons`. Repeating the same change succeeds and changes nothing; a new reason for someone who already left is given on screen.
- **Retries are safe.** Tools that add something take an `idempotency_key`: a new UUID for each add, reused on a retry, so nothing is added twice and no second invite is sent.
- **Clients can ask first.** These tools are marked `readOnlyHint: false`, so an app that asks before a change asks before these. Those that replace a value are also `destructiveHint: true` and `idempotentHint: true`. The three that book, move and cancel a call are `openWorldHint: true`, because they reach someone outside Uncava.
- **No removals.** Removing an executive needs a confirmation from a person, never from the model. Use the API's [versioned removal](/docs/developers/writes-and-retries#remove-with-the-version-you-read-etag-and-if-match) or the screen.

The full input and output schema of every tool is in the server's `tools/list` answer.

Next: [MCP security](/docs/developers/mcp-security).
