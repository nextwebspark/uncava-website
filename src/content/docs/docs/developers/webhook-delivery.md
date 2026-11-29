---
title: Webhook delivery and retries
description: How Uncava delivers webhooks — the ten-second answer, the retry schedule, when an endpoint is switched off, the delivery log and Send again.
keywords:
  - webhook retries
  - delivery log
  - redeliver
  - Send again
  - backoff
  - idempotency
  - local testing
sidebar:
  order: 20
lastUpdated: 2026-11-29
---

## What counts as delivered

Your endpoint must answer with a `2xx` status within ten seconds. Anything else is a failure: another status, a timeout or a redirect. Uncava never follows a redirect, and sends only to addresses that resolve to the public internet, checked on every attempt.

Answer first, then do the work. Put the message on a queue and return `200`, rather than calling other systems before you answer.

## Retries

A failed delivery is tried again on this schedule, each attempt signed afresh:

| Attempt | After the previous one |
| ------- | ---------------------- |
| 2       | 1 minute               |
| 3       | 5 minutes              |
| 4       | 30 minutes             |
| 5       | 2 hours                |
| 6       | 6 hours                |
| 7       | 24 hours               |

After the last attempt, the delivery is given up. You can still send it again from the log.

## When an endpoint is switched off

An endpoint that fails 20 deliveries in a row is switched off, and its row in Settings → **Webhooks** says **Switched off**. Uncava sends it nothing until it is turned back on. No email is sent when this happens, so watch your receiver's own health too.

Fix the receiver, then press **Turn on**. Delivery resumes from the next event. To re-send a delivery that failed, use **Send again** in its log.

## Duplicates and order

- **Expect duplicates.** A retry or a **Send again** repeats a message. Keep the `webhook-id` of each message you have handled, and skip one you have seen.
- **Order is not guaranteed.** Use `occurredAt`, and read the record through the [API](/docs/developers/quickstart) when the latest state matters.

## The delivery log

Press **Deliveries** on an endpoint to see its deliveries of the last 30 days, each with its attempts and the answers your endpoint gave. Older deliveries are deleted. **Send again** re-sends one; it appears in the log within a minute.

## Test on your own machine

Uncava sends only to public `https://` addresses, so it cannot reach `localhost`. To receive webhooks on your machine while you build:

1. **Open a tunnel**
   Run a tunnelling tool that gives your local port a public `https://` address.
2. **Add that address as an endpoint**
   In Settings → **Webhooks**, add the tunnel's address and copy the secret into your local settings.
3. **Send a test event**
   Press **Send test event** and watch it arrive.
4. **Delete the endpoint afterwards**
   Tunnel addresses change, and a dead one counts towards switching off.

Before going live, check your verifier with the [test vector](/docs/developers/verify-signatures#test-your-code).
