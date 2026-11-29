---
title: Connect Claude, ChatGPT or Cursor
description: Connect an AI app to Uncava so you can ask it about your positions, approve exactly what it may read, and create API keys for your own tools.
keywords:
  - MCP
  - API key
  - Claude
  - ChatGPT
  - Cursor
  - integrations
  - public API
sidebar:
  order: 3
lastUpdated: 2026-11-29
---

You can connect an AI app such as Claude, ChatGPT or Cursor to Uncava, then ask it about your positions in your own words — for example, “Brief me on where the CFO mapping for Halden stands.” The app reads only what you allow, as you.

:::note[Before you start]
Connecting AI apps and creating API keys is for staff. A hiring manager or client contact cannot do either.
:::

## Connect an AI app

1. **Copy the server address**
   Go to Settings → **Connected AI apps** and copy the **MCP server URL**.
2. **Add it to your AI app**
   In Claude, ChatGPT or Cursor, add a custom connector (also called an MCP server) and paste the address.
3. **Sign in to Uncava**
   The app sends you to Uncava. Sign in, pick the workspace and tick what the app may read.
4. **Ask away**
   Back in the app, ask about your positions, companies and executives.

![Settings → Connected AI apps with the MCP server address](../../../../assets/docs/ai/ai-apps.webp)
_Connected AI apps: the address to give your AI app, and the apps you have connected._

Each connected app is listed in Settings → **Connected AI apps** with **Disconnect**.

:::caution[It reads as you]
An AI app sees only what you could see yourself, within what you ticked. If you leave a position, the app loses it too.
:::

## Create an API key

API keys let your firm’s own tools read Uncava.

1. **Open API keys**
   Settings → **API keys**, then **Create key**.
2. **Describe it**
   Give it a **Name** that says what will use it.
3. **Choose the kind**
   **Personal** reads only the positions you can open, and stops working if you leave. **Workspace** (admins only) reads every position and outlives whoever made it.
4. **Choose what it can do**
   Pick its scopes. Positions, companies and candidates are read by default; contacts, compensation, demographics, documents and notes are separate choices.
5. **Set when it expires**
   In 30, 90 or 180 days, or in 1 year.
6. **Copy the key**
   You will not see it again. Choose **I’ve copied it** when it is stored safely.

Revoke a key from the same page when it is no longer needed.

:::note[Reading, and changing]
By default, AI apps and API keys can read only. Changing data through them must be switched on by your admin, where Uncava support has made it available.
:::
