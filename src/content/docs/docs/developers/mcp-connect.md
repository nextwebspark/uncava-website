---
title: Connect an MCP client
description: Connect Claude, Claude Code, ChatGPT, Cursor or your own agent to the Uncava MCP server, and allow it to make changes, step by step.
keywords:
  - MCP
  - Model Context Protocol
  - Claude Code
  - ChatGPT developer mode
  - Cursor
  - OAuth
  - Streamable HTTP
sidebar:
  order: 15
lastUpdated: 2026-12-28
---

Uncava runs an MCP server, so an AI app can work with your positions and the companies and executives on them. Ask it "Who are the finance chiefs at the shortlisted companies on the Group CFO search?", or tell it "Mark Nadia Haddad as contacted" once your workspace allows changes.

- **Server URL:** `https://beta.uncava.com/api/v1/mcp`. Copy it from Settings → **Connected AI apps**.
- **Transport:** Streamable HTTP. The server is stateless and never streams.
- **Reads, and changes you allow:** an app can also change where an executive or a company stands, plan tasks, write notes and book calls. See [Let an app make changes](#let-an-app-make-changes). Nothing is ever removed through MCP.
- **Who may connect:** staff only. A hiring manager's or client contact's account cannot connect an app.

:::note[Is it on for you?]
The MCP server is turned on for each Uncava deployment. If the server URL answers `404`, it is not on for yours yet: [contact us](/contact).
:::

## Two ways to sign in

|                     | OAuth (recommended)                                                                                                      | API key with AI access                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **For**             | Claude.ai, Claude Desktop, Claude Code, ChatGPT and any app that signs in by itself                                      | Cursor, scripts, the Claude and OpenAI APIs, and anything that sends a fixed header                                             |
| **How**             | Give the app the server URL. It opens Uncava, where you sign in, pick the workspace and tick what it may read and change | [Make a key](/docs/developers/authentication) with `mcp:use` (**AI access**) ticked, and give the app the key as a bearer token |
| **Reaches**         | The one workspace you picked, and only the positions you can open                                                        | A personal key: the positions you can open. A workspace key: every position                                                     |
| **Can change data** | Yes, each change you tick, with the workspace's permission                                                               | Yes, with a write scope and the workspace's permission                                                                          |
| **Ends**            | When you press **Disconnect**, leave the workspace or change your password                                               | When you revoke the key or it expires                                                                                           |

Both re-check your access on every call, so a position you lose today is gone from the app on its next call.

## Let an app make changes

Reading works as soon as an app is connected. For changes, two people say yes:

1. **An admin allows them for the workspace**
   In Settings → **API keys**, turn on **Changes through AI apps**. It is off until then, and apart from **Changes through API keys**.
2. **You tick them when you connect**
   The consent screen draws a **Change** box beside each subject's **Read**. Every change starts unticked, and ticking one ticks its read.

While the workspace allows no changes, the consent screen offers none. An app connected before that only reads: connect it again to tick the changes. Turning the switch off stops every connection's changes at once and leaves its reads working.

What each change covers is on [MCP tools](/docs/developers/mcp-tools#tools-that-change-data).

## Claude.ai and Claude Desktop

1. **Add a connector**
   Open **Settings → Connectors → Add custom connector**.
2. **Name it and paste the URL**
   Name it "Uncava" and paste the server URL.
3. **Connect**
   Press **Connect**. Uncava opens.
4. **Choose what Claude may read and change**
   Sign in, pick the workspace and tick what Claude may read and change.

The consent screen shows Claude as **Verified**. On a Team or Enterprise plan, an owner may have to add the connector for the organisation first.

## Claude Code

```bash
claude mcp add --transport http uncava https://beta.uncava.com/api/v1/mcp
```

Then run `/mcp` in Claude Code and choose **Authenticate** on `uncava`. Your browser opens the consent screen.

To use a key instead, for example in CI:

```bash
claude mcp add --transport http uncava https://beta.uncava.com/api/v1/mcp \
  --header "Authorization: Bearer $UNCAVA_API_KEY"
```

## ChatGPT

1. **Turn on developer mode**
   In ChatGPT, open **Settings → Apps → Advanced settings** and turn on **Developer mode**. On a Business or Enterprise plan, an admin may have to allow it.
2. **Create the app**
   Under **Apps**, choose **Create**.
3. **Point it at Uncava**
   Name it "Uncava", paste the server URL and choose **OAuth** authentication.
4. **Choose what ChatGPT may read and change**
   Sign in, pick the workspace and tick what ChatGPT may read and change.

## Cursor

Cursor's OAuth sign-in returns to a `cursor://` link, which any installed app can claim, so Uncava refuses it. Connect Cursor with a key. Put this in `~/.cursor/mcp.json`, or in `.cursor/mcp.json` for one project:

```json
{
  "mcpServers": {
    "uncava": {
      "url": "https://beta.uncava.com/api/v1/mcp",
      "headers": { "Authorization": "Bearer ${env:UNCAVA_API_KEY}" }
    }
  }
}
```

Keep the key in your environment, not in the file.

## The Claude API

With the MCP connector, the model calls Uncava from Anthropic's servers using the key you pass:

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "anthropic-beta: mcp-client-2025-11-20" \
  -H "content-type: application/json" \
  -d '{
    "model": "'"$MODEL"'",
    "max_tokens": 2000,
    "messages": [{ "role": "user", "content": "Which positions are open, and where does each stand?" }],
    "mcp_servers": [{
      "type": "url",
      "url": "https://beta.uncava.com/api/v1/mcp",
      "name": "uncava",
      "authorization_token": "'"$UNCAVA_API_KEY"'"
    }],
    "tools": [{ "type": "mcp_toolset", "mcp_server_name": "uncava" }]
  }'
```

## The OpenAI Responses API

```json
{
  "model": "<model>",
  "input": "Which positions are open, and where does each stand?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "uncava",
      "server_url": "https://beta.uncava.com/api/v1/mcp",
      "headers": { "Authorization": "Bearer <your Uncava key>" },
      "require_approval": "never"
    }
  ]
}
```

Choose `require_approval` to suit your agent. Leave approval on if the key holds a write scope.

## Your own agent

Any MCP client that speaks Streamable HTTP works. Let it run the OAuth flow, which it discovers from the server URL, or send `Authorization: Bearer <key>` on every request. With the Claude Agent SDK, for example:

```ts
mcpServers: {
  uncava: {
    type: 'http',
    url: 'https://beta.uncava.com/api/v1/mcp',
    headers: { Authorization: `Bearer ${process.env.UNCAVA_API_KEY}` },
  },
}
```

To try the server by hand, run the MCP Inspector (`npx @modelcontextprotocol/inspector`), choose **Streamable HTTP** through its proxy, paste the server URL and add the bearer header. A direct connection from the Inspector's web page is refused, because that page is another site.

## For OAuth client builders

- **Discovery:** `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server` on `beta.uncava.com`.
- **Clients:** public clients only. Register dynamically, or use a Client ID Metadata Document.
- **Flow:** authorisation code with PKCE (`S256`). Send the `resource` parameter naming the server URL.
- **Tokens:** an access token lasts an hour and is issued for the MCP server alone. Each refresh token works once, within 30 days.

## Limits

- **Calls:** 120 a minute for each connection or key. Past that, the answer is `429` with `Retry-After`.
- **Request size:** a request body is capped at 64 KB (`413`).
- **Answer size:** about 90,000 characters, roughly 25,000 tokens. A page that would pass the cap is cut short with a `notice`, and its `nextCursor` resumes where it stopped.
- **Paging:** lists take `limit` (25 by default, at most 100) and answer `nextCursor`; pass it back as `cursor`. Pass `response_format: "detailed"` for whole records instead of concise rows.

## When something goes wrong

| What you see                                                      | Why                                                        | What to do                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| `401` with `WWW-Authenticate: Bearer resource_metadata=…`         | No credential, or one that has ended                       | Reconnect the app, or use a live key                         |
| `403 insufficient_scope`                                          | An OAuth connection called a tool it was not granted       | Grant it when the app asks, or reconnect and tick it         |
| A tool error: "This connection lacks …"                           | A key called a tool it lacks the scope for                 | Make a key with that scope                                   |
| A tool error saying the workspace does not allow changes          | No admin has turned on **Changes through AI apps**         | Ask an admin, then connect the app again to tick the changes |
| A tool error: "No position … is readable through this connection" | The position is in another workspace, or you are not on it | Call `uncava_search_positions` to see what you can read      |
| `403` from a web page                                             | The page is on another site                                | Call the server from an app, not a web page                  |
| `404` on the server URL                                           | The MCP server is not on for this deployment               | [Contact us](/contact)                                       |

## Disconnect

- **One app:** Settings → **Connected AI apps**, then **Disconnect**. The app stops at its next call.
- **All of a person's apps:** an admin can disconnect them under **All** on the same page.
- **Every app at once:** changing or resetting your password disconnects every app on your account.

Next: [MCP tools](/docs/developers/mcp-tools).
