---
title: Security and two-factor sign-in
description: Turn on two-factor authentication with an authenticator app, keep your recovery codes safe, sign in with a code, and review the workspace audit log.
keywords:
  - 2FA
  - MFA
  - authenticator app
  - recovery codes
  - audit log
  - login security
sidebar:
  order: 6
lastUpdated: 2026-11-29
---

Two-factor authentication asks for a six-digit code from your phone after your password, so a stolen password alone cannot open your account.

:::note[Before you start]
Install an authenticator app on your phone, such as the one your firm recommends. Anyone can turn on two-factor for their own account in Settings → **Security**.
:::

## Turn on two-factor authentication

1. **Open Security**
   Go to Settings → **Security** and find **Two-factor authentication**.
2. **Flip the switch**
   The dialog **Turn on two-factor authentication** shows a QR code and a **Setup key**.
3. **Scan the code**
   Scan the QR code with your authenticator app, or type the setup key into it.
4. **Confirm**
   Enter your **Current password** and the **Code from your app**, then choose **Turn on**.
5. **Save your recovery codes**
   Uncava shows ten recovery codes. **Copy** or **Download** them, keep them somewhere safe away from your phone, then choose **I’ve saved them**.

![Settings → Security with two-factor authentication turned on](../../../../assets/docs/workspace/settings-security.webp)
_Security: two-factor authentication, with the number of recovery codes left._

:::caution[You will not see the recovery codes again]
Each recovery code signs you in once if you lose your phone. Turning two-factor on or off also signs out every other device.
:::

## Sign in with a code

After your password, or after signing in with Google or LinkedIn, Uncava asks for the **Code** from your authenticator app. Lost your phone? Choose **Use a recovery code instead** and enter one of your saved codes.

## New recovery codes, or turning it off

- **Get new recovery codes** replaces your codes. Any you still have stop working.
- To turn two-factor off, flip the switch and confirm with a code from your app or a recovery code.

## The audit log (admins)

Admins have an **Audit log** tab in Settings → **Security**. It records sign-ins, member and access changes, exports and downloads, settings changes, API keys and AI apps, and outreach — useful when a client or your compliance team asks who did what.

## Other security points

- **Sessions** — Settings → **Security** also lists where you are signed in, including the [Chrome extension](/docs/capture/install-the-extension). End any session you do not recognise.
- **Single sign-on** — **Continue with SSO** appears on the sign-in page. [SSO availability for your firm]
- **Sign-in errors** are deliberately vague: a wrong password, an unknown email and a locked account give the same message.
