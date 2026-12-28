---
title: Build on Uncava
description: The three ways to connect your own tools to Uncava — the REST API, the MCP server for AI apps and webhooks — and which one to choose.
keywords:
  - developers
  - API
  - MCP
  - webhooks
  - integration
  - REST
sidebar:
  order: 1
lastUpdated: 2026-12-28
---

Uncava has three ways in for your own software. Each reads and changes the same positions, companies and executives your team sees on screen, and each sees no more than the person or key behind it could see.

|                   | REST API                                  | MCP server                                            | Webhooks                                                |
| ----------------- | ----------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| **For**           | Your ATS, a BI dashboard, a sync script   | Claude, ChatGPT, Cursor and your own agents           | Anything that should react the moment something changes |
| **Direction**     | You ask Uncava                            | An AI app asks Uncava                                 | Uncava tells you                                        |
| **Signs in with** | An API key                                | OAuth, or an API key with AI access                   | A signing secret on each message                        |
| **Start here**    | [Quickstart](/docs/developers/quickstart) | [Connect an MCP client](/docs/developers/mcp-connect) | [Set up a webhook](/docs/developers/webhooks-setup)     |

- **API address:** `https://beta.uncava.com/api/v1/public`
- **MCP server address:** `https://beta.uncava.com/api/v1/mcp`
- **Webhooks** are sent to an `https://` address you choose.

:::note[What your workspace must switch on]

- **Reading** through the API works as soon as you have a key.
- **Changing data** is off until a workspace admin allows it, with one switch for AI apps and another for API keys. See [Let an app make changes](/docs/developers/mcp-connect#let-an-app-make-changes) and [Writes and retries](/docs/developers/writes-and-retries).
- **The MCP server** is turned on for each Uncava deployment. If its address answers `404`, it is not on for yours yet: [contact us](/contact).
- **Webhooks** are added by a workspace admin in Settings → **Webhooks**.

:::

## What stays on screen

Some things are a person's to do, so no key or AI app can do them:

- sending an email or enrolling executives in a sequence
- looking up an email address or phone number
- importing a spreadsheet

An AI app cannot remove an executive either; the API can, naming the version it read. For each of these, the API and the MCP server answer a link to the screen in Uncava where a person does it. See [Links into Uncava](/docs/developers/quickstart#hand-a-person-to-the-right-screen).

## What never leaves Uncava

- **Personal data needs its own permission.** An executive's contacts, package, gender and nationality come back empty unless the key or connection was given that permission.
- **A guess is not a fact.** Seniority and years of experience stay empty while they are only an AI suggestion that nobody has confirmed.
- **Never sent:** AI assessments, who added a row, and a brief's internal notes.
- **Webhook messages carry ids only,** never a note, a document, a task or a contact.

## The guides

- **REST API:** [Quickstart](/docs/developers/quickstart) · [Authentication and API keys](/docs/developers/authentication) · [Errors](/docs/developers/errors) · [Paging and rate limits](/docs/developers/paging-and-limits) · [Writes and retries](/docs/developers/writes-and-retries) · [Versions and changes](/docs/developers/versions-and-changes) · [API reference](/docs/developers/api-positions)
- **MCP server:** [Connect an MCP client](/docs/developers/mcp-connect) · [MCP tools](/docs/developers/mcp-tools) · [MCP security](/docs/developers/mcp-security)
- **Webhooks:** [Set up a webhook](/docs/developers/webhooks-setup) · [Webhook events](/docs/developers/webhook-events) · [Verify signatures](/docs/developers/verify-signatures) · [Delivery and retries](/docs/developers/webhook-delivery)

Not a developer? [Connect Claude, ChatGPT or Cursor](/docs/ai/connect-ai-apps) explains the same connection in plain terms.

The [OpenAPI document](/docs/developers/openapi.json) describes every route and can be imported into Postman, Bruno or any client generator.
