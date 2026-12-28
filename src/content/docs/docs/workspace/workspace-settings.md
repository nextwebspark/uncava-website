---
title: Workspace settings
description: The settings an admin looks after — workspace type, currency and time zone, pipeline stages and reasons, task presets, candidate tags, meetings and email.
keywords:
  - admin settings
  - pipeline stages
  - candidate tags
  - task presets
  - currency
  - time zone
  - configuration
sidebar:
  order: 4
lastUpdated: 2026-12-28
---

Settings has two parts. **Your account** holds your own profile, signature, notifications and security. **Workspace** holds the firm’s settings, which only an admin can change.

![Settings → General for a workspace admin](../../../../assets/docs/workspace/settings-general.webp)
_Settings → General: the workspace’s identity and defaults._

## General

- **Organization**, **Workspace name** and **Workspace URL** — who the workspace is.
- **Workspace type** — **Search firm** or **In-house talent team**. Switching changes the words and screens for everyone, but keeps every client, position and executive as it is.
- **Default region**, **Default currency**, time zone and date and time formats — used for every member until they choose their own in Settings → **Profile**. **Reset to standard** puts the country’s zone and the standard formats back.
- **Delete workspace** — at the foot of the page. Export your data first; see [Data, retention and deletion](/docs/privacy/data-and-retention).

## Pipeline stages

Settings → **Pipeline stages** sets the columns of every position’s pipeline and the statuses inside them. A new workspace starts with five stages:

| Stage          | Statuses (the first one is where a new card lands)                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Research**   | Identified, Not approached\*, Off-limits\*, Source                                                                                    |
| **Approach**   | Awaiting reply, Confirming interest, Call being arranged, Call arranged, Not interested\*, Unresponsive\*                             |
| **Assessment** | Screening arranged, Screened-out\*, Interview being arranged, Interview arranged, Not progressed\*, Recommended, Hold, Withdrew\*     |
| **Shortlist**  | Shortlisted, Presented – awaiting feedback, Client interview being arranged, Client interview arranged, Client rejected\*, Withdrew\* |
| **Offer**      | References, Client rejected after references\*, Offer extended, Declined offer\*, Placed, Withdrew\*                                  |

\* Out of process: whoever holds it moves to the board’s **Out of process** band and is not approached again.

As an admin you can:

1. **Rename, recolour and reorder** stages and statuses — drag a row, or focus it and use the arrow keys.
2. **Add a stage or status** with **New stage**, or inside a stage.
3. **Mark a status out of process**, so moving someone to it asks why they left.
4. **Retire** a status. It stays on the candidates who hold it, but is never offered again.
5. **Edit the reasons for leaving the process** — the list a consultant picks from, such as Compensation, Timing or Another offer, for each way out.

:::note
Workspaces created before the five-stage pipeline may still show their earlier stages. Everything here applies the same way.
:::

## Task presets

Settings → **Task presets** lists the next actions your team picks from when setting a task. Anyone can still type their own. **Most typed, not a preset** shows the titles your team typed by hand in the last 90 days, so you can turn the common ones into presets. Retire a preset you no longer want.

## Candidate tags

Settings → **Candidate tags** holds your team’s own labels on candidates, shared by every position. Anyone on the team can tag a person or create a tag from the candidate panel. An admin renames, recolours and retires tags here.

## Meetings & email

Settings → **Meetings & email** sets your team’s defaults. Each consultant can set their own in Settings → **Availability**.

- **Working hours** — the days and hours a booking link offers.
- **Daily email limit** — the most one mailbox sends through Uncava in a day.
- **Recently approached** — how many days back the [recently approached](/docs/outreach/recently-approached) warning looks (0 to 365, 90 by default; 0 turns it off).

## Other workspace settings

| Setting              | What it is for                                                                | Guide                                                                    |
| -------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Team**             | Opens the Team page.                                                          | [Invite your team](/docs/workspace/invite-your-team)                     |
| **Integrations**     | How your team’s mailboxes, calendars and video meetings connect.              | [Connect your mailbox and calendar](/docs/outreach/connect-your-mailbox) |
| **Templates**        | The role templates a new brief is drafted from.                               | [Role templates](/docs/positions/role-templates)                         |
| **Data & retention** | What the AI may do with people’s details, retention and the suppression list. | [How Uncava uses AI](/docs/ai/how-uncava-uses-ai)                        |
| **Billing**          | Your plan, seats and contact credits.                                         | —                                                                        |
| **API keys**         | Keys for your own tools, and whether AI apps and keys may make changes.       | [Connect Claude, ChatGPT or Cursor](/docs/ai/connect-ai-apps)            |
| **Webhooks**         | Sends events to your own systems.                                             | —                                                                        |
