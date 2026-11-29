---
title: Verify webhook signatures
description: Check that a webhook really came from Uncava before trusting it, with tested code in Node.js, Python and Java and a test vector to check yours.
keywords:
  - webhook signature
  - HMAC-SHA256
  - Standard Webhooks
  - webhook-signature
  - whsec
  - security
sidebar:
  order: 19
lastUpdated: 2026-11-29
---

Anyone can send a `POST` to your address. Check every message's signature before you act on it, and refuse any whose signature does not match or whose timestamp is more than five minutes from your clock.

Uncava follows [Standard Webhooks](https://www.standardwebhooks.com/), so any of its libraries can verify our messages too.

## The headers

| Header              | Holds                                                                          |
| ------------------- | ------------------------------------------------------------------------------ |
| `webhook-id`        | The event's id. The same on every retry and redelivery, so dedupe on it        |
| `webhook-timestamp` | Seconds since the Unix epoch, when this attempt was signed                     |
| `webhook-signature` | `v1,` then the base64 HMAC-SHA256 of `<webhook-id>.<webhook-timestamp>.<body>` |

The HMAC key is the signing secret's bytes: the part after `whsec_`, decoded from base64. Each attempt is signed afresh, so a retry carries a new timestamp and signature.

## How to check

1. **Read the raw body.** Sign the exact bytes you received. Parsing the JSON and serialising it again changes them.
2. **Check the timestamp.** Refuse a message more than five minutes from your clock, so a recorded message cannot be replayed later.
3. **Compute the signature** over `id.timestamp.body` with the decoded secret.
4. **Compare in constant time** against each `v1,` entry in `webhook-signature`. The header may hold several, separated by spaces.
5. **Answer quickly.** Answer `2xx` within ten seconds, then do the work. See [Delivery and retries](/docs/developers/webhook-delivery).

## Node.js

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOLERANCE_SECONDS = 5 * 60;

/** headers: lower-case header names. rawBody: the body exactly as received, a Buffer or string. */
export function verifyWebhook(secret, headers, rawBody, nowSeconds = Date.now() / 1000) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'] ?? '';
  if (!id || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > TOLERANCE_SECONDS) return false;

  const key = Buffer.from(secret.slice('whsec_'.length), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.`).update(rawBody).digest();

  return (headers['webhook-signature'] ?? '').split(' ').some((entry) => {
    const [version, value = ''] = entry.split(',');
    const given = Buffer.from(value, 'base64');
    return version === 'v1' && given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

With Express, read the body raw on the webhook route only: `express.raw({ type: 'application/json' })`.

## Python

```python
import base64
import hashlib
import hmac
import time

TOLERANCE_SECONDS = 5 * 60


def verify_webhook(secret, headers, raw_body, now=None):
    """headers: lower-case header names. raw_body: the body exactly as received, as bytes."""
    now = time.time() if now is None else now
    webhook_id = headers.get("webhook-id")
    timestamp = headers.get("webhook-timestamp", "")
    if not webhook_id or not timestamp.isdigit():
        return False
    if abs(now - int(timestamp)) > TOLERANCE_SECONDS:
        return False

    key = base64.b64decode(secret.removeprefix("whsec_"))
    signed = f"{webhook_id}.{timestamp}.".encode() + raw_body
    expected = base64.b64encode(hmac.new(key, signed, hashlib.sha256).digest()).decode()

    for entry in headers.get("webhook-signature", "").split():
        version, _, value = entry.partition(",")
        if version == "v1" and hmac.compare_digest(value, expected):
            return True
    return False
```

With Flask, the raw body is `request.get_data()`; with Django, `request.body`.

## Java

```java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public final class WebhookVerifier {

    private static final long TOLERANCE_SECONDS = 5 * 60;

    /** headers: lower-case header names. rawBody: the body exactly as received. */
    public static boolean verify(String secret, Map<String, String> headers, byte[] rawBody, long nowSeconds) {
        String id = headers.get("webhook-id");
        String timestamp = headers.getOrDefault("webhook-timestamp", "");
        if (id == null || !timestamp.matches("\\d+")) return false;
        if (Math.abs(nowSeconds - Long.parseLong(timestamp)) > TOLERANCE_SECONDS) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            byte[] key = Base64.getDecoder().decode(secret.substring("whsec_".length()));
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            mac.update((id + "." + timestamp + ".").getBytes(StandardCharsets.UTF_8));
            byte[] expected = mac.doFinal(rawBody);
            for (String entry : headers.getOrDefault("webhook-signature", "").split(" ")) {
                String[] parts = entry.split(",", 2);
                if (parts.length == 2 && parts[0].equals("v1")
                        && MessageDigest.isEqual(Base64.getDecoder().decode(parts[1]), expected)) {
                    return true;
                }
            }
            return false;
        } catch (IllegalArgumentException | java.security.GeneralSecurityException malformed) {
            return false;
        }
    }
}
```

Call it with `Instant.now().getEpochSecond()` as `nowSeconds`.

## Test your code

Check your verifier against this message before you go live. It was signed with a published test secret, never a real one. Its timestamp is in the past, so pass `1764347451` as the current time.

|                     | Value                                                |
| ------------------- | ---------------------------------------------------- |
| Secret              | `whsec_AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA=` |
| `webhook-id`        | `6f1c7b5e-1d3a-4e8b-9c2f-0a7d5e3b1c90`               |
| `webhook-timestamp` | `1764347451`                                         |
| `webhook-signature` | `v1,TIiUK0uw7kuOeLC7QvE5bP84DIJfrKEqbuatREbvEGk=`    |

The body, exactly, with no line break at the end:

```text
{"id":"6f1c7b5e-1d3a-4e8b-9c2f-0a7d5e3b1c90","type":"webhook.test","occurredAt":"2025-11-28T16:30:51Z","workspaceId":"0b9e4c2a-5f61-4d7e-8a3b-2c1d9e0f7a64","actor":{"kind":"USER","id":"a41d7c3e-9b2f-4e6a-8d15-3c7f0b2e9a18","via":"UNCAVA"},"data":{"endpointId":"e5a8f2c1-7b3d-4f9e-a6c0-1d2e3f4a5b6c"}}
```

Your verifier should accept it, and refuse it when you change one character of the body, or pass a current time ten minutes later.

Then press **Send test event** on your endpoint in Settings → **Webhooks** and check your receiver accepts a real one.
