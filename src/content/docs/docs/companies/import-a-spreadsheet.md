---
title: Import a spreadsheet
description: Bring a CSV or Excel long list of companies and people into a position. Uncava matches your columns, you confirm them, and nothing is written until you do.
keywords:
  - CSV import
  - Excel import
  - upload list
  - bulk import
  - migrate data
  - longlist
sidebar:
  order: 4
lastUpdated: 2026-11-29
---

Already have a long list in a spreadsheet? Import it into a position. Uncava matches your columns to its fields, shows you the result, and writes nothing until you confirm.

:::note[Before you start]
You need to be on the position’s team. The file can be CSV, TSV, `.xlsx` or `.xls`, up to 10 MB and 5,000 rows, with one row per person at a company. Only the first sheet is read.
:::

## Steps

1. **Open the import**
   On **In universe**, open **Advanced** and choose **Import spreadsheet…**.
2. **Choose your file**
   Drop it into **Choose a CSV or Excel file**. Not sure of the layout? **Download a sample file** with this position’s columns already in it.
3. **Check the column matching**
   Each **Column in your file** shows sample values and what it **Imports as**. Change any match, choose **Don’t import**, or choose **New column…** to keep it as a column of this position.
4. **Decide on LinkedIn research**
   **I’m okay with enriching people and companies from LinkedIn** is ticked by default. It fills only empty fields from the LinkedIn links in your file; what your file says is kept.
5. **Import**
   Choose **Import {n} rows**. The result lists the companies and people added or updated, any new columns, and each row skipped with its reason.

![The column-matching step of the spreadsheet import](../../../../assets/docs/companies/import-map.webp)
_Check how each of your columns will be imported before anything is written._

## How columns are matched

Headers Uncava already knows are matched at once. Only a header in doubt goes to the AI — and it receives the header and the shape of its values, never the values themselves. If the AI cannot be reached, Uncava matches known spellings on its own and tells you to check them.

| Your header     | Imports as | Matched by         |
| --------------- | ---------- | ------------------ |
| `Full Name`     | Name       | Known spelling     |
| `Co.`           | Company    | Known spelling     |
| `Current role`  | Title      | AI (header only)   |
| `Notice period` | New column | No field covers it |

## What the import does with your data

- **People are matched, not duplicated.** A row is matched to someone you already hold by LinkedIn profile, then email, then name at the same company.
- **A blank cell never clears** a value Uncava already holds.
- **Market figures win.** A company that came from the market keeps the market’s figures.
- **Notes are filed once.** A note column becomes a note on the person or company.
- **Your file’s status column is not imported.** Set statuses in Uncava.
- **People on the suppression list are refused.**

:::caution[Large files are not researched automatically]
A file with more than 250 LinkedIn links is imported without the LinkedIn research step.
:::

## Custom columns

A header no field covers can become a column on this position only. See [Columns and export](/docs/companies/columns-and-export).
