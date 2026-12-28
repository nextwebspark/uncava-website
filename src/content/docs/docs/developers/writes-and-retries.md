---
title: Writes and retries
description: Change positions, companies and executives through the Uncava API safely, with the workspace switch, idempotency keys and versioned removals.
keywords:
  - write access
  - Idempotency-Key
  - ETag
  - If-Match
  - retries
  - external writes
sidebar:
  order: 6
lastUpdated: 2026-12-28
---

A key can change data as the screens do: open a position, add an executive, move a company's stage, plan a task, file a document, add a note or book a call. Every change is audited with the key that made it, and lands in the record's history.

## Three things must say yes

1. **The key holds the write scope.** For example, `candidates:write` to change an executive. See [scopes](/docs/developers/authentication#scopes).
2. **The workspace allows it.** A workspace admin turns on **Changes through API keys** under **Changes from outside Uncava** in Settings → **API keys**. It is off until then, and a change answers `403 EXTERNAL_WRITES_DISABLED`. Changes through AI apps have [their own switch](/docs/developers/mcp-connect#let-an-app-make-changes).
3. **Whoever the key acts as could make the change.** A personal key acts as its owner, who must be able to work the position. A workspace key acts as its own service account, or as the member it names with `Uncava-On-Behalf-Of`.

:::note[Not every deployment has writes yet]
Changing data through the API is turned on for each Uncava deployment. Where it is not on, every write route answers `404`. If you need it, [contact us](/contact). Changes through a [connected AI app](/docs/developers/mcp-connect) do not depend on it.
:::

## Example

```bash
# Mark an executive contacted
curl -s -X PUT "$BASE/projects/$PROJECT_ID/candidates/$CANDIDATE_ID/status" \
  -H "Authorization: Bearer $UNCAVA_API_KEY" -H "Content-Type: application/json" \
  -d '{"status":"contacted"}'
```

A write answers the record as it now stands.

## Look up what a change asks for

Some changes name a person, a reason or a time. Read the list first:

- **`reasonId`**, for a status that leaves the process such as not interested: `GET /projects/{projectId}/exit-reasons`
- **`assigneeUserId`**, for planning or changing a task: `GET /projects/{projectId}/task-assignees`
- **`ownerUserId`**, for giving a person an owner: `GET /people/owners`
- **`startsAt`**, for booking or moving a call: `GET /projects/{projectId}/candidates/{candidateId}/meetings/slots` answers the free times

Each exit reason lists the statuses it is offered at and whether it needs a `note`. Repeating a status change with the same reason and note changes nothing. A different reason for a status already held is `409 EXIT_REASON_NOT_OFFERED`: change it on the executive's record in Uncava.

## Book a call

`POST /projects/{projectId}/candidates/{candidateId}/meetings` books a call from the connected calendar of whoever the key acts as.

:::caution[It sends a real invite]
The executive receives the invite at once and moves to Engaged. Moving or cancelling the call tells them too.
:::

- The time must be free on that calendar, and the invite goes only to an address on file for the executive. One marked do not contact is refused.
- Send an `Idempotency-Key`, so a retry sends no second invite.
- After `502 MEETING_BOOK_UNCONFIRMED` the invite may have gone. List the executive's meetings before you book again.
- Only a call booked in Uncava, on your own calendar, can be moved or cancelled.

## Retry an add safely: Idempotency-Key

Routes that add something (`POST`) take an `Idempotency-Key` header. The one exception puts talent-pool people on a position, and adds nobody twice on its own. Send a new value you make, such as a UUID, with each add, and the same value again if you retry it.

```bash
curl -s -X POST "$BASE/projects/$PROJECT_ID/candidates" \
  -H "Authorization: Bearer $UNCAVA_API_KEY" -H "Content-Type: application/json" \
  -H "Idempotency-Key: 6c1f0a9e-2b7d-4c55-9a1e-3f6b8d2e7c10" \
  -d '{"fullName":"Rania Haddad","title":"Group Finance Director"}'
```

- The same key and body within 24 hours answer the first add's result, its `201` included, with `Idempotent-Replayed: true`. Nobody is added twice.
- The same key with a different body is `422 IDEMPOTENCY_KEY_REUSED`.
- A retry while the first is still running is `409 IDEMPOTENCY_IN_PROGRESS`.
- An add that failed gives its key back, so a corrected retry runs.
- Idempotency keys belong to the API key that sent them.

`PUT` routes can be retried as they are: setting the same status or stage twice leaves the same result.

## Remove with the version you read: ETag and If-Match

Every read of an executive carries an `ETag`, their version on the position. A removal must name it:

```bash
ETAG=$(curl -sI "$BASE/projects/$PROJECT_ID/candidates/$CANDIDATE_ID" \
  -H "Authorization: Bearer $UNCAVA_API_KEY" | awk -F': ' 'tolower($1)=="etag"{print $2}' | tr -d '\r')

curl -s -X DELETE "$BASE/projects/$PROJECT_ID/candidates/$CANDIDATE_ID" \
  -H "Authorization: Bearer $UNCAVA_API_KEY" -H "If-Match: $ETAG"
```

- Without `If-Match`, the answer is `428 PRECONDITION_REQUIRED`.
- With a version the executive has moved past, or a weak or wildcard tag, it is `412 PRECONDITION_FAILED`. Read them again and decide again.
- A removal deletes the position's research on that executive.

## Rules every change keeps

- **A body takes its fields and no others.** An unknown field is `400 VALIDATION_FAILED`, never silently ignored.
- **The screens' rules apply.** Adding someone already on the position is `409 CANDIDATE_ALREADY_MAPPED`, and a person your workspace must not contact is refused.
- **A position's own columns are written, never read.** A column key the position does not define, or a value its type refuses, is `400 VALIDATION_FAILED`. Use `GET /projects/{projectId}/columns` to see the keys.
- **A logged email is the mailbox's to file,** so a note with `kind: "email"` is refused.
- **A mention notifies.** A note that mentions a colleague as `@[Name](user:<id>)` tells them, as on screen.

Every route, with its body and answers, is in the [API reference](/docs/developers/api-positions).
