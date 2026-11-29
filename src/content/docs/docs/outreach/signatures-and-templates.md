---
title: Email signatures and templates
description: Build your email signature from your profile, save emails you write often as templates, share them with your team, and personalise them with variables.
keywords:
  - email signature
  - email templates
  - merge fields
  - variables
  - canned emails
sidebar:
  order: 2
lastUpdated: 2026-11-29
---

A signature closes every email you send from Uncava. A template is an email you write often — a first approach, a follow-up, an interview confirmation — saved so you can apply it in a moment.

## Create your email signature

1. **Open Email signature**
   Settings → **Email signature**, then **New signature**.
2. **Pick a layout**
   Uncava fills it in from your profile and your workspace.
3. **Check your details**
   Name, title, phone, mobile, LinkedIn, email, website and office address, plus anything else you want to add.
4. **Choose the extras**
   **Show my photo**, **Show the company logo** and **Book a call with me**, which adds your booking link.
5. **Save it**
   Choose **Save signature**. With several signatures, **Make default** sets the one the composer ticks.

![The email signature editor with a live preview](../../../../assets/docs/outreach/signature.webp)
_Email signature: built from your profile, previewed as the executive will see it._

## Create an email template

1. **Open Email templates**
   Settings → **Email templates**, then **New template**.
2. **Write it**
   Give it a **Name**, an optional **Subject** (used only for a new email; a reply keeps its own) and the **Email body**.
3. **Add variables**
   Insert variables such as `{{firstName}}` or `{{currentCompany}}`; each is filled in for every executive when the email is written.
4. **Share it, if you like**
   Tick **Share with workspace** so your whole team can use it.

You can also save an email you are writing as a template, with **Save as template** in the composer.

## Variables

| Variable              | Filled in with             |
| --------------------- | -------------------------- |
| `{{firstName}}`       | The executive’s first name |
| `{{currentTitle}}`    | Their current title        |
| `{{currentCompany}}`  | Their current employer     |
| `{{positionTitle}}`   | The position’s title       |
| `{{location}}`        | Their location             |
| `{{senderFirstName}}` | Your first name            |
| `{{bookingLink}}`     | Your booking link          |

Add a **fallback** after a bar for an executive with no value: `{{firstName|there}}` reads “there” when no first name is on file. If a variable has nothing on file and no fallback, Uncava highlights it and holds the email until you fill it in or remove it.

:::caution[Shared templates reach everyone]
A change to a shared template reaches everyone who uses it next, and is recorded in the audit log. Templates never include a signature — the composer adds yours.
:::
