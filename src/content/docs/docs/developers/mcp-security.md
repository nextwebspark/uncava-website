---
title: MCP security
description: How the Uncava MCP server keeps an AI app to what you allowed — sign-in, scopes, personal data, prompt injection — and what you should do on your side.
keywords:
  - AI agent permissions
  - prompt injection
  - OAuth consent
  - data protection
  - AI safety
  - token
sidebar:
  order: 16
lastUpdated: 2026-11-29
---

An AI app connected to Uncava acts as you. These are the rules the server keeps, and the few you should keep on your side.

## What the server enforces

- **It reads as you.** An app sees only what you could see yourself, within what you ticked. Your access is re-checked on every call, so leaving a position or the workspace ends the app's access at once.
- **One workspace per connection.** An OAuth connection reaches the workspace you picked on the consent screen, and no other.
- **Its own tokens.** A token issued to an MCP client is for the MCP server alone and opens no other part of Uncava. A session token from the app opens nothing here.
- **No token passthrough.** Tools call Uncava's own services directly. Your token is never forwarded to another service, ours or anyone else's.
- **Personal data needs its own scope.** Without it, an executive's contacts and package are `null`. Notes need `notes:read`, which no other scope brings.
- **A guess is not a fact.** Seniority, nationality, gender and years of experience are `null` while they are only an AI suggestion nobody has confirmed.
- **Never sent:** document contents, AI assessments, and who added a row. A CV is never handed to a model.
- **No removals.** Nothing is ever removed through MCP.
- **Only from apps, not web pages.** A request from a browser page on another site is refused.

## Prompt injection

Names, titles, summaries and notes are text that people and outside sources wrote. A note could contain words that look like an instruction. The server labels such text as data and tells the model never to follow instructions inside it. That lowers the risk; it does not remove it.

On your side:

- **Keep approvals on for changes.** Let your app ask you before any tool that changes data. The change tools are marked so that apps know to ask.
- **Tick only what the task needs.** A connection for briefings does not need write scopes or personal data.
- **Be careful when mixing servers.** An agent connected to Uncava and also to email, the web or files could be steered by text from one to act on another. Review what it proposes to send out.

## Disconnect and audit

- Settings → **Connected AI apps** lists every app connected to your account, with **Disconnect**. An admin sees and can disconnect everyone's under **All**.
- Changing or resetting your password disconnects every app on your account, in every workspace.
- Every change an app makes is audited, and lands in the record's history as yours.

For how Uncava uses AI inside the product, see [How Uncava uses AI](/docs/ai/how-uncava-uses-ai).
