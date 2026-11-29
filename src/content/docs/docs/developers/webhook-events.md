---
title: Webhook events
description: Every Uncava webhook event, the message envelope each one arrives in, the data it carries, and how to skip echoes of your own changes.
keywords:
  - event catalogue
  - event types
  - payload
  - candidate.status_changed
  - position.created
  - envelope
sidebar:
  order: 18
lastUpdated: 2026-11-29
---

## Events

| Type                       | Sent when                                      | `data` holds                                                                                       |
| -------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `candidate.status_changed` | An executive's status on a position changed    | `positionId`, `candidateId`, `personId`, `fromStatus`, `toStatus`, `toStatusLabel`, `outOfProcess` |
| `candidate.added`          | An executive was added to a position           | `positionId`, `candidateId`, `personId`                                                            |
| `candidate.removed`        | An executive was removed from a position       | `positionId`, `candidateId`, `personId`                                                            |
| `company.stage_changed`    | A company moved to another stage of a position | `positionId`, `companyId`, `fromStage`, `toStage`                                                  |
| `position.created`         | A position was opened                          | `positionId`, `title`                                                                              |
| `webhook.test`             | An admin pressed **Send test event**           | `endpointId`                                                                                       |

A message names records by id and statuses by key. It never carries a note, a document, a task or a contact, nor the note written with a status change. Read what you need through the [API](/docs/developers/quickstart) with a key.

## The envelope

Every event arrives in the same envelope:

```json
{
  "id": "6f1c7b5e-…",
  "type": "candidate.status_changed",
  "occurredAt": "2026-11-28T16:20:51.101Z",
  "workspaceId": "0b9e…",
  "actor": { "kind": "USER", "id": "a41d…", "via": "API_KEY_PERSONAL" },
  "data": {
    "positionId": "…",
    "candidateId": "…",
    "personId": "…",
    "fromStatus": "identified",
    "toStatus": "contacted",
    "toStatusLabel": "Contacted",
    "outOfProcess": false
  }
}
```

| Field         | Holds                                                                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | The event's id. The same on every retry and every **Send again**, and the same as the `webhook-id` header                                                |
| `type`        | One of the events above                                                                                                                                  |
| `occurredAt`  | When the change happened, in UTC                                                                                                                         |
| `workspaceId` | The workspace it happened in                                                                                                                             |
| `actor.kind`  | `USER` (a person), `SERVICE` (a workspace key's own account) or `SYSTEM` (an automation)                                                                 |
| `actor.id`    | The person or service account, when there is one                                                                                                         |
| `actor.via`   | How the change was made: `UNCAVA` (on screen), `API_KEY_PERSONAL`, `API_KEY_SERVICE`, `MCP_OAUTH`, `MCP_API_KEY` or `ASSISTANT` (Uncava's own assistant) |
| `data`        | The event's own fields, as listed above                                                                                                                  |

## Skip echoes of your own changes

An integration that writes through a key also hears about its own changes. Skip them by `actor.via` and `actor.id`: a workspace key's changes arrive with `actor.kind` `SERVICE`, `actor.via` `API_KEY_SERVICE` and the key's service account as `actor.id`.

## Events are sent with the change

An event is recorded in the same transaction as the change. If the change is rolled back, no event is sent. Events can arrive out of order: use `occurredAt`, and read the record through the API when the latest state matters.

Next: [Verify signatures](/docs/developers/verify-signatures).
