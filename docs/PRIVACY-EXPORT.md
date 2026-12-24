# Privacy and exports

Kompas Evidence is a local research tool. Searches, counts and exports operate on the journal available in the current browser session (or supplied to the local developer API). They do not upload data, search external websites, or write to browser storage automatically.

Every export is a separate user action. Choosing to save a file is not consent to share or publish it.

## Which export should I choose?

| Export | Includes | Important limits |
|---|---|---|
| Private full JSON (existing Save/export) | Current records, IDs, names, dates, notes, source URLs, evidence, tasks, hypotheses, and saved checkpoints | A complete workspace backup; checkpoint copies can retain records deleted from the current tree. Store securely. |
| Current-record CSV | All fields of the **selected** current record category, including IDs and free text. Choose people, links, entries, documents, evidence, tasks, or hypotheses. | For spreadsheets or further local processing, not a complete journal backup or restore file. Excludes all checkpoint snapshots and import warnings. Treat as sensitive; inspect before sharing. |
| Aggregate summary JSON | Fixed record counts and status/outcome counts, including number of checkpoints and import warnings | Does not include names, IDs, dates, source URLs, free text, checkpoint titles, or snapshot records. Counts can still reveal sensitive information, especially with small or distinctive datasets. Not guaranteed anonymous. |

All three preserve the original current journal data; CSV formula safeguards may alter the exported representation of a potentially executable cell only. The app does not generate a GEDCOM file from these exports, automatically redact arbitrary notes, infer who is living, or claim that a dataset is anonymized.

## Inventory and older checkpoints

The privacy inventory produces counts only. It displays the number of records in each current category and the total number of checkpoints. Archived-people and archived-record counts are **sums across all stored checkpoint snapshots**, not counts of unique people or items. The archived-record count includes all seven exportable categories (including people). It excludes import warnings and checkpoint metadata.

A record that has been removed from the current journal may remain in an older checkpoint. Current CSV and aggregate counts do not include the contents of checkpoints. Full JSON intentionally includes checkpoints for restoration. Use the checkpoint deletion and browser-copy management controls explicitly if you no longer want those copies; deleting a current item alone is not enough. This application cannot erase downloaded files, browser/operating-system backups, or copies you have shared.

## Local developer API

In Node.js, require `dist/privacy-core.js`; in the app, use `KompasPrivacy` after the journal module is loaded.

- `summary(state)`: returns a JSON-compatible object with fixed schema, record counts, known status and outcome categories and a fixed caution. No dynamic keys or user-supplied text are copied. An application may add its own filename or date when saving it, but those are not part of this API output.
- `inventory(state)`: returns current counts, checkpoint count, archived-people and archived-record sums, and fixed warning codes. `fullJsonIncludesCheckpoints` describes the full export format even when there are no saved checkpoints.
- `csv(state,type)`: returns a current-record CSV string with a header and CRLF line endings. Each field is explicitly allowlisted. `TYPES` and `FIELDS` expose this fixed schema. Type selection outside `TYPES` is rejected.

The input passes through journal validation/migration (v1/v2/v3) and is not mutated. Output is bounded to 16 million UTF-16 code units per CSV export; oversized CSVs fail explicitly. Use full JSON for a complete backup.

All CSV cells are quoted and internal quote characters doubled. Formula-like values beginning with `=`, `+`, `-`, or `@` (also after whitespace, control and Unicode format characters) receive a leading apostrophe. Values starting with TAB, CR or LF are also prefixed. This helps prevent formula execution in common spreadsheet programs but cannot guarantee safety in every importer or downstream workflow, particularly if another tool strips the protection. Preserve the original journal, and inspect untrusted data before opening exported files.

## Current-record search

The search engine takes a validated journal (normalize v1/v2 imports first using the existing journal API). It searches only the seven current record categories with explicit field allowlists and directly associated people/relationship/document/hypothesis names as relevant. It never searches checkpoint contents, import warnings, or arbitrary additional properties. Case and diacritics are folded for a literal AND substring search across fields. Matching text and snippets are plain text; no identity inference, phonetic matching, translation, transliteration or indirect relationship traversal is performed.

Limitations: a query may contain at most 200 characters and 20 distinct terms; each returned page has at most 100 results, with offset pagination. The engine applies an explicit local-work bound, so very broad searches can require narrower scope. Empty queries return no matches. Search queries and results can contain sensitive material even though they stay in memory and are never automatically exported or persisted.
