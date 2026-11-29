---
title: Read the brief from a document
description: Let Uncava read the client’s position description and fill in the brief, then check each field it filled, see the passage it came from, and undo it.
keywords:
  - upload job description
  - JD
  - parse document
  - AI extraction
  - autofill brief
  - position description
sidebar:
  order: 3
lastUpdated: 2026-11-29
---

Uncava can read a position description and fill in the brief for you. Each field it fills is marked, so you can see where the value came from and change or undo it.

:::note[Before you start]
You need a PDF, `.docx` or `.txt` file of up to 10 MB. An old Office file (`.doc`, `.xls` or `.ppt`) can be attached but not read — save it as `.docx` or PDF first.
:::

## Steps

1. **Attach the document**
   On the brief’s **Role Brief** step, drop the file into **Attach the position description**. Uncava reads it straight away.
2. **Wait for the read**
   A message tells you how many fields were read, for example “read 14 fields from CFO brief.pdf”. If the document matches a role template and you have not edited the brief yet, the template is applied first.
3. **Check what was filled**
   A field Uncava filled carries a small sparkle. Hover over it, or tab to it, to see the passage it came from and how sure Uncava is: **High confidence**, **Medium confidence** or **Worth checking**.
4. **Keep, change or undo**
   Edit any value like any other field, or choose **Undo** in the sparkle’s card to clear it.
5. **Read again on later steps**
   **Reporting** and **Assessment Criteria** have **Read from document** in their headers. On Role Brief, the file’s card has **Extract with AI**.

![A brief field filled from the document, with its source passage and confidence](../../../../assets/docs/positions/read-provenance.webp)
_Every field read from the document shows the passage it came from and how sure Uncava is._

## What Uncava reads, and what it leaves alone

| Section             | Read from the document?                             |
| ------------------- | --------------------------------------------------- |
| Role Brief          | Yes — the role, its details and the mandate context |
| Reporting           | Yes — the reporting lines it can find               |
| Assessment Criteria | Yes — criteria and competencies                     |
| Compensation        | **Never.** Pay is always entered by your team.      |

:::caution[Your own typing always wins]
Uncava never overwrites a field you typed yourself. The one exception is the role title: a title stated in the document replaces it, and cannot be undone from the sparkle.
:::

## If the read goes wrong

- **Part of the document could not be read** — the rest is filled and a notice names what was missed. Choose **Read again**, or fill the gap by hand.
- **Nothing could be read** — check it is the position description, not a cover letter or an empty template.
- **The reader could not be reached** — nothing was filled. Wait a moment and choose **Read again**.

After you reload the page, a filled field’s card says “From the document” but no longer offers **Undo**.
