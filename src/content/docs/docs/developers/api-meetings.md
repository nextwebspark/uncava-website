---
title: 'API reference: meetings'
description: 'Every Uncava API route for calls with executives: finding free times on your calendar, booking, moving and cancelling, with parameters and answers.'
keywords:
  - 'meetings endpoint'
  - 'book a call'
  - 'calendar'
  - 'free times'
  - 'invite'
sidebar:
  order: 12
---

<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->

Every route for meetings, with its parameters and answers.

Base address: `https://beta.uncava.com`. Every route needs `Authorization: Bearer <key>`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).

## List your own meetings today

```http
GET /api/v1/public/me/meetings
```

Needs `meetings:read`. The meetings with executives on the key owner's connected calendar today, as Home shows them. A workspace key names whose day with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `timeZone` | query | string | no | The IANA time zone today is read in; UTC when left out |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The meetings, soonest first | [MyMeetings](/docs/developers/api-objects#mymeetings) |
| 400 | A workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED), or a parameter is not one of its values (VALIDATION_FAILED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |

## List an executive's meetings

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}/meetings
```

Needs `meetings:read`. The meetings on the team's calendars with this executive: the coming ones soonest first, then the latest past ones. Never the attendees' addresses.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The executive's meetings | [Meetings](/docs/developers/api-objects#meetings) |
| 400 | A field is missing or out of range (VALIDATION_FAILED), the address is not on file for the executive (OUTREACH_ADDRESS_NOT_ON_FILE), the time cannot be booked (MEETING_SLOT_INVALID), or a workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the call is on someone else's calendar (MEETING_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or meeting in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | No mailbox is connected, or it needs reconnecting (MAILBOX_UNAVAILABLE, MAILBOX_NOT_CONNECTED, MAILBOX_RECONNECT_NEEDED), nor is Zoom for a Zoom call (ZOOM_UNAVAILABLE, ZOOM_NOT_CONNECTED, ZOOM_RECONNECT_NEEDED), the time is no longer free (MEETING_SLOT_TAKEN), the executive is marked do not contact or their processing is restricted (MEETING_DO_NOT_CONTACT, PERSON_PROCESSING_RESTRICTED), or the call was not booked in Uncava, has begun or has left the calendar (MEETING_NOT_EDITABLE, MEETING_GONE) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
| 502 | The calendar could not be read or would not take the change (MEETING_CALENDAR_UNAVAILABLE, MEETING_BOOK_FAILED, MEETING_BOOK_UNCONFIRMED, MEETING_UPDATE_FAILED). After MEETING_BOOK_UNCONFIRMED the invite may have gone: check the calendar before booking again | [Problem](/docs/developers/api-objects#problem) |

## Book a call with an executive

```http
POST /api/v1/public/projects/{projectId}/candidates/{candidateId}/meetings
```

Needs `meetings:write`. Sends the invite from your own calendar to an address on file for the executive, as Book a call does, and moves them to Engaged. Send an `Idempotency-Key` so a retry sends no second invite. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `Idempotency-Key` | header | string | no | 1 to 255 printable characters naming this booking, such as a UUID |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [NewMeeting](/docs/developers/api-objects#newmeeting)

| Answer | When | Body |
| --- | --- | --- |
| 201 | The call as booked | JSON |
| 400 | A field is missing or out of range (VALIDATION_FAILED), the address is not on file for the executive (OUTREACH_ADDRESS_NOT_ON_FILE), the time cannot be booked (MEETING_SLOT_INVALID), or a workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the call is on someone else's calendar (MEETING_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or meeting in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | No mailbox is connected, or it needs reconnecting (MAILBOX_UNAVAILABLE, MAILBOX_NOT_CONNECTED, MAILBOX_RECONNECT_NEEDED), nor is Zoom for a Zoom call (ZOOM_UNAVAILABLE, ZOOM_NOT_CONNECTED, ZOOM_RECONNECT_NEEDED), the time is no longer free (MEETING_SLOT_TAKEN), the executive is marked do not contact or their processing is restricted (MEETING_DO_NOT_CONTACT, PERSON_PROCESSING_RESTRICTED), or the call was not booked in Uncava, has begun or has left the calendar (MEETING_NOT_EDITABLE, MEETING_GONE) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
| 502 | The calendar could not be read or would not take the change (MEETING_CALENDAR_UNAVAILABLE, MEETING_BOOK_FAILED, MEETING_BOOK_UNCONFIRMED, MEETING_UPDATE_FAILED). After MEETING_BOOK_UNCONFIRMED the invite may have gone: check the calendar before booking again | [Problem](/docs/developers/api-objects#problem) |

## Find free times on your calendar

```http
GET /api/v1/public/projects/{projectId}/candidates/{candidateId}/meetings/slots
```

Needs `meetings:read`. The free stretches inside your working hours, read from your own connected calendar, over 1 to 7 days. A workspace key names who it acts for with `Uncava-On-Behalf-Of`.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `from` | query | string (date) | no | The first day, as YYYY-MM-DD; today when absent |
| `days` | query | integer (int32) (default 7) | no | How many days, 1 to 7 |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 200 | The free times | [MeetingSlots](/docs/developers/api-objects#meetingslots) |
| 400 | A field is missing or out of range (VALIDATION_FAILED), the address is not on file for the executive (OUTREACH_ADDRESS_NOT_ON_FILE), the time cannot be booked (MEETING_SLOT_INVALID), or a workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the call is on someone else's calendar (MEETING_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or meeting in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | No mailbox is connected, or it needs reconnecting (MAILBOX_UNAVAILABLE, MAILBOX_NOT_CONNECTED, MAILBOX_RECONNECT_NEEDED), nor is Zoom for a Zoom call (ZOOM_UNAVAILABLE, ZOOM_NOT_CONNECTED, ZOOM_RECONNECT_NEEDED), the time is no longer free (MEETING_SLOT_TAKEN), the executive is marked do not contact or their processing is restricted (MEETING_DO_NOT_CONTACT, PERSON_PROCESSING_RESTRICTED), or the call was not booked in Uncava, has begun or has left the calendar (MEETING_NOT_EDITABLE, MEETING_GONE) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
| 502 | The calendar could not be read or would not take the change (MEETING_CALENDAR_UNAVAILABLE, MEETING_BOOK_FAILED, MEETING_BOOK_UNCONFIRMED, MEETING_UPDATE_FAILED). After MEETING_BOOK_UNCONFIRMED the invite may have gone: check the calendar before booking again | [Problem](/docs/developers/api-objects#problem) |

## Move a booked call

```http
PUT /api/v1/public/projects/{projectId}/candidates/{candidateId}/meetings/{meetingId}
```

Needs `meetings:write`. Only a call booked in Uncava, on your own calendar; the executive receives the updated invite.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `meetingId` | path | string (uuid) | yes | The meeting's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

**Body** (`application/json`): [MeetingMove](/docs/developers/api-objects#meetingmove)

| Answer | When | Body |
| --- | --- | --- |
| 204 | The call was moved |  |
| 400 | A field is missing or out of range (VALIDATION_FAILED), the address is not on file for the executive (OUTREACH_ADDRESS_NOT_ON_FILE), the time cannot be booked (MEETING_SLOT_INVALID), or a workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the call is on someone else's calendar (MEETING_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or meeting in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | No mailbox is connected, or it needs reconnecting (MAILBOX_UNAVAILABLE, MAILBOX_NOT_CONNECTED, MAILBOX_RECONNECT_NEEDED), nor is Zoom for a Zoom call (ZOOM_UNAVAILABLE, ZOOM_NOT_CONNECTED, ZOOM_RECONNECT_NEEDED), the time is no longer free (MEETING_SLOT_TAKEN), the executive is marked do not contact or their processing is restricted (MEETING_DO_NOT_CONTACT, PERSON_PROCESSING_RESTRICTED), or the call was not booked in Uncava, has begun or has left the calendar (MEETING_NOT_EDITABLE, MEETING_GONE) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
| 502 | The calendar could not be read or would not take the change (MEETING_CALENDAR_UNAVAILABLE, MEETING_BOOK_FAILED, MEETING_BOOK_UNCONFIRMED, MEETING_UPDATE_FAILED). After MEETING_BOOK_UNCONFIRMED the invite may have gone: check the calendar before booking again | [Problem](/docs/developers/api-objects#problem) |

## Cancel a booked call

```http
DELETE /api/v1/public/projects/{projectId}/candidates/{candidateId}/meetings/{meetingId}
```

Needs `meetings:write`. Only a call booked in Uncava, on your own calendar; the executive is told it is cancelled.

| Parameter | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `projectId` | path | string (uuid) | yes | The position's id |
| `candidateId` | path | string (uuid) | yes | The executive's id within the position |
| `meetingId` | path | string (uuid) | yes | The meeting's id |
| `Uncava-On-Behalf-Of` | header | string (uuid) | no | A workspace key only: the user id of an active staff member this change is made for. It is checked against their own access and recorded as theirs; it never widens the key's. Required where the change is a person's: opening a position, changing a task, a note, the talent pool. |

| Answer | When | Body |
| --- | --- | --- |
| 204 | The call was cancelled |  |
| 400 | A field is missing or out of range (VALIDATION_FAILED), the address is not on file for the executive (OUTREACH_ADDRESS_NOT_ON_FILE), the time cannot be booked (MEETING_SLOT_INVALID), or a workspace key named no member to act for (API_KEY_ON_BEHALF_OF_REQUIRED) | [Problem](/docs/developers/api-objects#problem) |
| 401 | The key is missing, invalid, revoked or expired (API_KEY_INVALID) | [Problem](/docs/developers/api-objects#problem) |
| 403 | The key lacks the scope (API_KEY_SCOPE_MISSING), the workspace does not allow changes through keys (EXTERNAL_WRITES_DISABLED), the caller may not work the position (FORBIDDEN), or the call is on someone else's calendar (MEETING_NOT_YOURS) | [Problem](/docs/developers/api-objects#problem) |
| 404 | No such position, executive or meeting in the key's workspace (NOT_FOUND) | [Problem](/docs/developers/api-objects#problem) |
| 409 | No mailbox is connected, or it needs reconnecting (MAILBOX_UNAVAILABLE, MAILBOX_NOT_CONNECTED, MAILBOX_RECONNECT_NEEDED), nor is Zoom for a Zoom call (ZOOM_UNAVAILABLE, ZOOM_NOT_CONNECTED, ZOOM_RECONNECT_NEEDED), the time is no longer free (MEETING_SLOT_TAKEN), the executive is marked do not contact or their processing is restricted (MEETING_DO_NOT_CONTACT, PERSON_PROCESSING_RESTRICTED), or the call was not booked in Uncava, has begun or has left the calendar (MEETING_NOT_EDITABLE, MEETING_GONE) | [Problem](/docs/developers/api-objects#problem) |
| 429 | Too many requests (RATE_LIMITED); wait for Retry-After seconds | [Problem](/docs/developers/api-objects#problem) |
| 502 | The calendar could not be read or would not take the change (MEETING_CALENDAR_UNAVAILABLE, MEETING_BOOK_FAILED, MEETING_BOOK_UNCONFIRMED, MEETING_UPDATE_FAILED). After MEETING_BOOK_UNCONFIRMED the invite may have gone: check the calendar before booking again | [Problem](/docs/developers/api-objects#problem) |
