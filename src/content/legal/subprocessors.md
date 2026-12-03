---
lastUpdated: 2026-12-03
reviewedByCounsel: true
---

These are the third parties that process personal data for Uncava. Each is bound by a contract to protect the data and use it only to provide its service to us.

**Uncava is hosted in the European Union.** The application, its database, documents, logs and AI run on Google Cloud in the EU, and so do the mailbox connector and the Notetaker. Where a provider below processes data outside the EU, the transfer relies on the European Commission's standard contractual clauses, or on the EU-US Data Privacy Framework where the provider is certified, with the UK International Data Transfer Addendum for data from the UK. The [Data processing addendum](/dpa#annex-2-transfer-mechanisms) sets this out.

## Infrastructure

| Provider     | What it does for Uncava                                                                                | Data it receives                                                                                                                                                               | Location                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Google Cloud | Cloud Run and Cloud SQL: hosts the application and its database                                        | everything in the service                                                                                                                                                      | EU: the Netherlands (`europe-west4`)                                                      |
| Google Cloud | Cloud Storage: stores documents, photos, attachments and workspace exports                             | the files you upload or export                                                                                                                                                 | EU: the Netherlands (`europe-west4`)                                                      |
| Google Cloud | Secret Manager: holds the encryption keys                                                              | no personal data                                                                                                                                                               | EU                                                                                        |
| Google Cloud | Cloud Logging: keeps application logs for 30 days                                                      | logs with email addresses, profile links and phone numbers masked                                                                                                              | EU                                                                                        |
| Google Cloud | Vertex AI (Gemini): summarises, drafts briefs, proposes companies, assesses candidates, writes openers | the record, notes, CV text, call transcripts or assistant question the feature reads, with contact details removed; never compensation                                         | EU: Vertex AI's EU endpoint                                                               |
| Resend       | Sends account, notification and privacy email, and delivers website enquiries to our inbox             | users' names and email addresses; executives' names and email addresses on privacy notices and consent requests; candidate names in notification emails; enquiry form contents | EU: sends from Ireland (`eu-west-1`); account records and email logs in the United States |
| Stripe       | Takes payment for subscriptions; an independent controller of the card data it collects                | the workspace name; the payer's card, billing address and tax id                                                                                                               | United States                                                                             |
| Firebase     | Hosts the uncava.com website                                                                           | visitors' IP address, requested page and browser                                                                                                                               | Global content delivery network                                                           |
| Google Cloud | Cloud Functions: receives the website's enquiry form and passes it to Resend                           | what you type into the form                                                                                                                                                    | EU: the Netherlands (`europe-west4`)                                                      |

Uncava never holds card numbers.

## Email, calendar and meetings

These act only when a user connects the matching account or a workspace turns the feature on.

| Provider  | What it does for Uncava                                                                       | Data it receives                                                                                                                        | Location                       |
| --------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Nylas     | Connects mailboxes and calendars to send outreach and show replies, and runs the booking page | the mailbox connection, emails sent and the replies to them, calendar events; on the booking page, the visitor's IP and what they enter | EU                             |
| Recall.ai | Optional calendar sync, and the Notetaker that records calls a consultant sends it into       | calendar access; the call's audio and video, to transcribe it                                                                           | EU: Frankfurt (`eu-central-1`) |

## Company and executive data

These supply professional information about executives, and receive the profile addresses or searches a firm looks up.

| Provider    | What it does for Uncava                             | Data it receives                                     | Location              |
| ----------- | --------------------------------------------------- | ---------------------------------------------------- | --------------------- |
| Bright Data | Professional profile data                           | profile addresses; company and role searches         | not limited to the EU |
| HarvestAPI  | Refreshes a public professional profile on request  | a profile address                                    | not limited to the EU |
| ContactOut  | People search and business email and phone look-ups | profile addresses; company, title and name searches  | United States         |
| Mapbox      | Maps and place look-ups for the talent map          | a company's city and country; users' IP from the map | United States         |

## Not sub-processors

- **Google, Microsoft and Zoom**, when a user connects their own mailbox, calendar or Zoom account: Uncava sends email, reads replies and books meetings through that user's own account, under the user's own agreement with the provider. The same holds for **Google and LinkedIn** sign-in.
- **Apollo** supplies the company database. It holds companies, not people, and receives nothing from Uncava.
- **Cloudflare** answers DNS for uncava.com and sees no personal data.
- **Fonts** in the application and on uncava.com are served by Uncava itself.

## Changes to this list

We update this page before a new sub-processor starts processing customer data, and email every workspace admin at least 30 days before the change takes effect. An admin can object in Settings → Data & retention → Sub-processor changes until that date, as the [Data processing addendum](/dpa#sub-processors) describes.
