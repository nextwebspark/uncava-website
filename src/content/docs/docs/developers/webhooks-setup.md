---
title: Set up a webhook
description: Add a webhook endpoint in Uncava, choose its events, keep its signing secret and send a test event, so your system hears about changes as they happen.
keywords:
  - webhooks
  - endpoint
  - signing secret
  - test event
  - notifications
  - events
sidebar:
  order: 17
lastUpdated: 2026-11-29
---

A webhook tells an address you choose when something happens on a position: an executive's status changes, a company moves stage, a position opens. Each message is a signed JSON `POST`, sent within about a minute of the change, whether it was made on screen, through an API key or by an AI app.

:::note[Before you start]
Only a workspace admin can add webhooks, and only on screen: no API key or AI app can add, change or read one. You need an `https://` address on the public internet that answers within ten seconds.
:::

## Steps

1. **Open webhooks**
   In Uncava, go to Settings → **Webhooks** and press **Add endpoint**.
2. **Enter the address**
   An `https://` address on the public internet. Uncava never follows a redirect from it.
3. **Choose the events**
   Under **What it hears about**, tick the events it should receive. See [Webhook events](/docs/developers/webhook-events).
4. **Copy the signing secret**
   The secret, a `whsec_…` value, is shown once. Store it where your receiver can read it, then press **I've copied it**.
5. **Send a test event**
   Press **Send test event**. A `webhook.test` message arrives, and appears under **Deliveries** within a minute.
6. **Check the signature**
   Before your receiver trusts a message, it checks the `webhook-signature` header. See [Verify signatures](/docs/developers/verify-signatures).

## Good to know

- **Up to ten endpoints** per workspace.
- **A lost secret cannot be shown again.** Delete the endpoint and add it again to get a new secret.
- **To change an endpoint's events,** delete it and add it again with the new events.
- **An endpoint that keeps failing is switched off.** Its row then says **Switched off**, and Uncava sends it nothing. Fix the receiver, then press **Turn on**: delivery resumes from the next event. See [Delivery and retries](/docs/developers/webhook-delivery).
- **Delete an endpoint** with **Delete**, then **Delete endpoint**. Uncava stops sending to it and drops the deliveries still waiting to be retried.
- **Messages carry ids only,** never a note, a document, a task or a contact. Read what you need through the [API](/docs/developers/quickstart).

Next: [Webhook events](/docs/developers/webhook-events).
