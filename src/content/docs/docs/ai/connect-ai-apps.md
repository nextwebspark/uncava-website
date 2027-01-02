---
title: Connect Claude, ChatGPT or Cursor
description: Connect an AI app to Uncava to ask about your positions, update records and book calls in your own words, and choose what it may read and change.
keywords:
  - MCP
  - API key
  - Claude
  - ChatGPT
  - Cursor
  - integrations
  - public API
  - ask how to use Uncava
sidebar:
  order: 3
lastUpdated: 2027-01-02
---

You can connect an AI app such as Claude or ChatGPT to Uncava, then work on your positions in your own words. Ask “Brief me on where the CFO mapping for Halden stands,” or say “Mark Nadia Haddad as contacted.” The app reads and changes only what you allow, as you.

:::note[Before you start]
Connecting AI apps and creating API keys is for staff. A hiring manager or client contact cannot do either.
:::

## Let AI apps make changes (admins)

Reading works without this step. Changes are off for the whole workspace until an admin allows them:

1. **Open API keys**
   Go to Settings → **API keys**.
2. **Turn on Changes through AI apps**
   It has its own switch, apart from **Changes through API keys**.

![Settings → API keys with the two switches for changes from outside Uncava](../../../../assets/docs/ai/external-changes.webp)
_API keys: the switch that lets AI apps make changes, once each person ticks them._

Turning the switch off again stops every app’s changes at once. The apps can still read.

## Connect an AI app

1. **Copy the server address**
   Go to Settings → **Connected AI apps** and copy the **MCP server URL**.
2. **Add it to your AI app**
   In Claude, open **Settings → Connectors → Add custom connector** and paste the address. ChatGPT needs its developer mode, and Cursor connects with an API key instead: [see the steps for each app](/docs/developers/mcp-connect).
3. **Sign in to Uncava**
   The app sends you to Uncava. Sign in and pick the workspace.
4. **Tick what the app may read and change**
   Everyday reading is ticked for you. Personal data and every change start unticked, so tick only what you want. Then press **Allow**.
5. **Ask away**
   Back in the app, start with a position’s name, as you would with a colleague.

![The Uncava screen that asks what an AI app may read and change](../../../../assets/docs/ai/ai-consent.webp)
_What the app may do: **Read** and **Change** are separate boxes, and each change is yours to tick._

![Settings → Connected AI apps with the MCP server address](../../../../assets/docs/ai/ai-apps.webp)
_Connected AI apps: the address to give your AI app, and the apps you have connected._

Each connected app is listed in Settings → **Connected AI apps** with **Disconnect**.

:::note[Connected your app before changes were allowed?]
It can only read. Connect it again to tick the changes.
:::

## What you can ask

| To                      | Ask, for example                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| Plan your day           | “What is on my plate today, and who am I meeting?”                                             |
| Catch up                | “Where does the Halden CFO search stand, and who said yes?”                                    |
| Prepare                 | “Read the brief and the companies to leave out, then tell me which mapped executives fit best” |
| Move someone on         | “Mark Nadia Haddad as contacted on the CFO search”                                             |
| Record why someone left | “Nadia isn’t interested because of the package. Update the status”                             |
| Plan a follow-up        | “Give Sofia a task to call Karim Aziz tomorrow at 10:00 Dubai time”                            |
| Build the list          | “Find renewable energy companies in Saudi Arabia with over 1,000 people and add the best ten”  |
| Find people you know    | “Which CFOs in the UAE do we already have in our talent pool?”                                 |
| Improve the brief       | “Add ‘has led an IPO’ to what the CFO must have”                                               |
| Book a call             | “Find a free half hour on my calendar this week and book a call with Nadia”                    |
| Learn how to do it      | “How do I connect my email?” or “How do I upload a CV?”                                        |

Your app may ask you to approve each change. Read what it is about to do before you say yes.

:::caution[Booking a call sends a real invite]
The executive receives it at once, from your own connected calendar. Moving or cancelling the call tells them too.
:::

## What an AI app can change

With your tick, and your admin’s switch on, it can:

- open a position and set its target date
- change a position’s brief and its off-limits companies, where you may edit them yourself
- add companies and executives to a position, move their stage, change an executive’s status, and add and fill in your own columns
- correct an executive’s details, such as their title, employer, city or LinkedIn profile
- plan, change, finish and cancel tasks
- add, rewrite and pin notes, as you
- tag people, give them an owner, mark them **Do not contact** and add them to a position
- book, move and cancel calls from your own calendar

It can never:

- remove an executive, a company or anything else
- take a file from your chat: to add a CV or another document, it gives you a link to the executive’s **Documents** tab
- change contact details, compensation or an executive’s background
- clear **Do not contact**: you do that in Uncava
- send an email, look up contact details, start a sequence or import a spreadsheet. For these it gives you a link to the right screen in Uncava.

:::caution[It acts as you]
An AI app sees and changes only what you could yourself, within what you ticked. Its changes are in the record’s history as yours, and you can put them right on screen. If you leave a position, the app loses it too.
:::

## Create an API key

API keys let your firm’s own tools work with Uncava, and connect AI apps that cannot sign in, such as Cursor.

1. **Open API keys**
   Settings → **API keys**, then **Create key**.
2. **Describe it**
   Give it a **Name** that says what will use it.
3. **Choose the kind**
   **Personal** reaches only the positions you can open, and stops working if you leave. **Workspace** (admins only) reaches every position and outlives whoever made it.
4. **Choose what it can do**
   Pick its scopes. Positions, companies and candidates are read by default. Contacts, compensation, demographics, documents, notes and each kind of change are separate choices. For an AI app, tick **AI access** too.
5. **Set when it expires**
   In 30, 90 or 180 days, or in 1 year.
6. **Copy the key**
   You will not see it again. Choose **I’ve copied it** when it is stored safely.

Revoke a key from the same page when it is no longer needed.

:::note[Changing data with a key]
An AI app using a key follows the **Changes through AI apps** switch. Your own tools follow **Changes through API keys**, which works only where Uncava has turned on changes through the API: [contact us](/contact) if you need it.
:::

Building your own agent, or want every tool listed? See [Connect an MCP client](/docs/developers/mcp-connect) and [MCP tools](/docs/developers/mcp-tools).
