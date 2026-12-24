# Evidence laboratory and document library (journal JSON version 2)

Version 2 remains readable in v0.6. See [Research navigator schema v3](RESEARCH-SCHEMA.md) for the additional task, hypothesis and checkpoint arrays; document fields are unchanged.

This version adds a reusable document library to the local research journal. Version 1 JSON from v0.3 remains readable: importing it retains the existing root, people, relationship claims, their assigned statuses, research entries and import warnings. The new `documents` and `evidence` arrays are initially empty. A link's new `statusReason` text is initially empty. There is no automatic creation of evidence, change of confidence, or merging of duplicate people during migration. Export creates version 2.

The original source file is not modified. The journal is a local user-authored record of claims and sources; it does not authenticate documents or independently establish parentage.

## Documents

Each document record has a unique string `id` and nonempty `title`. Optional text fields:

| Field | Meaning |
|---|---|
| `recordType`, `sourceName` | Type and collection/book/source name |
| `url` | Reference locator; only safe HTTP(S) URLs can be opened via deliberate navigation |
| `archive`, `fund`, `inventory`, `case`, `folio` | Archive references to identify a particular item |
| `checkedDate` | Date the researcher checked the source |
| `transcription` | Original-language transcription supplied by the user |
| `translation` | Translation supplied by the user |
| `notes` | Additional description or limitations |
| `originalStatus` | One of `not_reviewed`, `index_only`, `original_reviewed`, `unavailable`; user-selected, not independently validated |

A title alone is not sufficient to establish duplicate identity. The library detects a conservative duplicate only when the normalized URL **and title**, or complete archive/fund/inventory/case/folio reference **and title**, exactly match another document. Different documents may appear on one archive page. Use the existing document when a duplicate is detected; the app does not silently overwrite it or perform fuzzy document matching.

## Evidence attachments

A single document may have multiple explicit evidence attachments. Each attachment has a unique `id`, `documentId`, at least one `personId` or `linkId`, and these optional text fields: `fragment`, `quotation`, `argumentsFor`, `argumentsAgainst`, `frames`, `coverage`, `unchecked`, `notes`.

The attachment references an existing document and person/relationship. If both person and link are specified, the person must be one endpoint of that relationship. A document's bibliographic data is shared, while specific quotation, location and interpretation are separate per attachment. Keep an exact citation or transcription distinct from the inference drawn from it.

Deleting a document removes its attachments, not people, relationship claims, assigned statuses or earlier journal entries. Deleting a person or claim removes its associated attachments; the independent document remains in the library. The UI confirms destructive operations. Changing relationship endpoints with attached evidence or research entries is blocked to prevent carrying an old source into an unrelated claim.

## Research status

The researcher selects the status. New manual assignments of `confirmed` require a nonempty `statusReason`. A previously imported or existing confirmed status is retained even if it lacks an explicit explanation. Missing-reason, missing-document, original-not-reviewed and missing-fragment reminders are review prompts, not proof scores. A reviewed original plus an excerpt and explanation still does not guarantee a correct relationship: the record and identity must be evaluated by the researcher.

## Temporary image viewer

A scan/image selected in the current browser session may be opened and adjusted locally. File bytes are **not** embedded in document metadata, JSON, a saved browser journal or the source project. Reopen the scan from the original private filesystem during another session. PDF handling uses the browser's local viewer if supported, with a fallback to the device's own viewer. The app does not automatically transcribe, translate, OCR, authenticate or send files to an external service.

The app's in-memory data and explicitly saved JSON/browser copies may contain sensitive personal information. Keep the latter private. No source code example or test data represents the user's real family.
