---
title: Data & retention settings
description: Every card in Settings → Data & retention explained — AI on people, contact lookup, candidate privacy, retention, the suppression list and exports.
keywords:
  - data retention
  - privacy settings
  - lawful basis
  - consent requests
  - suppression list
  - notice versions
  - workspace export
sidebar:
  order: 3
lastUpdated: 2026-12-04
---

Settings → **Data & retention** is where an admin decides what Uncava may do with the people your workspace holds, what those people are told, and how long they are kept. Each card links to its section on this page.

:::note[Admins only]
Only workspace admins see this page. Some cards appear only once data protection is switched on for your workspace. If you do not see them, ask Uncava support.
:::

## AI on people

Two switches decide what the AI may do with people’s details: **Draft assessments with AI** and **AI-enrich on capture**. A consultant reviews every suggestion before anything is saved, and Uncava never guesses a person’s nationality or gender. See [How Uncava uses AI](/docs/ai/how-uncava-uses-ai#the-ai-on-people-switches-admins) for what each switch does.

## Contact lookup

**Find email and phone** lets a consultant look up a person’s private email and phone from their LinkedIn profile. Each lookup uses credits.

- Turning it off keeps every email and phone already found.
- In some jurisdictions, currently the three UAE ones, Uncava holds lookup off until the data provider confirms in writing how it collected these details. The switch then shows off and cannot be turned on. Uncava turns it back on once that is settled.

## Candidate privacy

Your firm is the controller of the people it holds, so every privacy notice and outreach email names your firm, never Uncava. No privacy notice can be sent until the **firm’s legal name**, the **privacy contact email** and the **privacy notice link** are saved.

| Setting               | What it does                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jurisdiction          | Where your firm is regulated. A UAE jurisdiction (onshore, DIFC or ADGM) requires consent requests, so the mode stays on **Notices and consent requests**. |
| Firm’s legal name     | Named as the controller in every privacy notice and outreach email.                                                                                        |
| Privacy contact email | Replies to a privacy notice go here.                                                                                                                       |
| Privacy notice link   | Your firm’s own privacy notice. Every notice and outreach email links to it.                                                                               |
| Default lawful basis  | **Legitimate interest**, **Consent** or **Contract**. Recorded for every candidate unless someone records another basis on them.                           |
| Mode                  | **Notices**: candidates are told you hold their details. **Notices and consent requests**: they can also be asked to agree to the uses below.              |

### Notice versions

Publish a version each time your privacy notice changes. Every notice, outreach email and consent answer records the version in force, so you can always show which notice a person saw.

- A version name is up to 32 characters and can never be reused.
- Once a version exists, the notice link changes only by publishing a new version.
- People told before keep the version they saw. **Candidates** → **Show** → **On an older notice** finds people last told under an older version.
- **History** lists every version, who published it and when.

### Consent requests

In **Notices and consent requests** mode, each use is asked on its own, with nothing ticked. Not answering changes nothing.

| Use                                                | Notes                                                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Keep my details on file for future roles           | **Valid for** 12, 24 or 36 months. While it is given, the candidate is kept past your retention period. |
| Share my profile with a client for a specific role | Asked for one position at a time. The email says “a confidential client” unless you name the client.    |
| Career and market updates                          | Recorded only. Uncava sends no updates; it tells you who agreed to yours.                               |

- **Ask again** sends the candidate one email a set number of days (0 to 90) before their consent ends. 0 never asks again: consent simply ends on its date.
- **Renewal email** is the wording of that email. Edit its subject and message with the variables `{{firstName}}`, `{{firmName}}`, `{{agreedOn}}`, `{{endsOn}}` and `{{months}}`, or reset it to Uncava’s wording. The **Choose your answer** button, how your firm uses AI, your privacy notice and the person’s rights, and the footer naming your firm are always added.
- **Consent register** downloads every request and answer as a CSV. Each download is recorded in the audit log.

For sending notices and asking for consent day to day, see [Candidate privacy](/docs/privacy/candidate-privacy).

## Candidate retention

**Keep candidates untouched for** 12, 24, 36 or 60 months after their last activity, once they are in no live position, or **Never delete**. Nobody is deleted without review: whoever passes the period waits under [Due for deletion](#due-for-deletion) until an admin deletes them or keeps them for another period.

### In consent mode

Each person’s consent sets when they are listed for review, and the period above is not used:

| Consent                 | Listed for review                                                              |
| ----------------------- | ------------------------------------------------------------------------------ |
| No consent              | 6 months after their last activity                                             |
| Consent for a position  | While the position is open, then 12 months after it closes                     |
| Consent to keep on file | Until the consent ends                                                         |
| Consent asked           | 3 months from the request, answered or not                                     |
| Do not contact          | Never contacted again; their suppression entry stays until an admin removes it |

The longest clock wins.

### Never contacted

Separately, anyone never contacted and without consent is deleted automatically 6 months after they were added, or after the last position they were on was archived. Someone on a live position, restricted, or kept by an admin is not deleted. This applies whatever period you choose.

## Due for deletion

**Review** opens the people past your retention period, untouched longest first.

- **Keep** holds the selected people for another period, counted from today.
- **Delete selected** deletes them permanently, after you confirm: their profile, contacts, notes, documents, emails, meetings and recordings, on every position. This cannot be undone.
- The audit log records that they were deleted under your retention period, never their names.
- Passing the period is not an objection, so a person deleted here is not added to the suppression list.

## Suppression list

**Manage** opens the people nobody in your workspace may add again. The Capture extension, imports, Find executives, People search and adding by hand all check it first, and stop.

- Add a LinkedIn profile, an email, or both, with a reason (**Added by an admin** or **Objected**) and a note of up to 500 characters.
- A permanent deletion adds its own entry, with the reason **Erased**.
- Each entry is kept as a one-way hash, so the list can never be read back into names. Only the note says who an entry is for.
- Someone already on file stays until you delete them from **Candidates**.
- **Remove** lets that person be added again. Every entry added or removed is recorded in the audit log.

## Sub-processor changes

Uncava announces any new outside provider that will handle your workspace’s data, a sub-processor, 30 days before it starts. Each change shows when it takes effect; **Object…** sends your objection, and Uncava contacts you about it before the change takes effect. Once a change is in effect it can no longer be objected to.

## Export workspace data

**Start export** builds one zip of everything in your workspace: positions, candidates, notes, documents and the audit log.

- It is built in the background, and you are emailed when it is ready. You can leave the page.
- The zip can be downloaded for 7 days, then it is deleted.
- Only admins can start an export. Starting one and every download are recorded in the audit log.

To delete the whole workspace, see [Data, retention and deletion](/docs/privacy/data-and-retention#delete-the-workspace-admins).

:::caution[Your firm is the controller]
Uncava gives you the tools; your firm decides its jurisdiction, lawful basis, notice and retention period. Check these with your data protection adviser.
:::
