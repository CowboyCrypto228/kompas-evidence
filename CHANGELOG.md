# Changelog

## v1.0.1 — 2026-12-24

- Fixed localization of independent GEDCOM matching notices when switching between Russian and English, retaining the current success or error message and manual mapping.
- Added bidirectional locale-switch regression coverage for match feedback, including confirmation and other transient notices.
- No change to journal schema, matching decisions, source data or privacy behavior.

## v1.0.0 — 2026-12-24

- Stable, dependency-free Node module and unified local CLI for audits, independent matching and validated research journals.
- Counts-only CLI defaults; explicit detailed output for record-level search, timeline, CSV, migration and GEDCOM import.
- Local developer and agent workflow documentation, runnable fictional examples and preserved legacy CLI entry points.
- Keyboard focus, mobile controls and long-record layout improvements; reduced-motion preference applies across workspaces.
- Expanded Node 22/24 CI workflow with all core, DOM-model, static and one-file build checks.
- 125 automated tests and six DOM suites passed locally. Native browser and assistive-technology verification are separate.

## v0.7.0 — 2026-12-24

- Local search over seven current journal collections, with contextual navigation and bounded literal matching.
- Counts-only sharing and data inventory, explicit private per-collection CSV export with spreadsheet-formula protection.
- Improved mobile layout; separate warnings for current records, saved checkpoints and local data retention.
- 115 automated tests, plus six DOM suites.

## v0.6.0 — 2026-12-24

- Local research navigator with tasks, historical place/jurisdiction fields, source coverage and blockers.
- Separate hypotheses and arguments, never automatically applied to the family tree.
- Chronology distinguishes historical assertions from dates of checking records; conservative date conflict reminders, no proof inference.
- Up to five explicit manual checkpoints, validated restore, clear retention/privacy warnings. Journal schema v3 preserves v1/v2 data.
- 102 automated tests (86 prior + 16 research/chronology and checkpoint regressions), plus five independent DOM suites.

## v0.5.0 — 2026-12-24

- Explainable candidate matching between independent GEDCOM exports, with explicit one-to-one user review.
- Transparent ranking factors, conflicting input signals, alternate fields and bounded candidate indexing; no automatic identity merge.
- Compare only parent-role assertions whose endpoints are manually paired, reporting excluded unmatched assertions separately.
- Private mapping export/import bound to the selected file signatures; additional local CLI and synthetic examples.
- 86 automated tests, including 16 matcher/CLI regressions, plus independent DOM and static checks.

## v0.4.0 — 2026-12-24

- Simple entry points for a new tree, an existing file, or a fictional example.
- Reusable document library with separate evidence attachments to people or relationships.
- Manual status explanations and missing-provenance reminders.
- Local image viewer with zoom, rotation and contrast; no OCR or remote upload.
- Version 2 journal JSON; version 1 imports retain prior people, links, statuses and research entries.
- 70 automated core/CLI/journal/evidence tests plus separate DOM checks.

## v0.3.0 — 2026-12-24

- Ancestor tree, research log, local persistence and backup; GEDCOM import and 18 external research resources.
- 56 automated tests.

## v0.2.0 — 2026-12-24

- Browser UI for comparing two GEDCOM revisions, filters, detailed reports, offline build and CLI.
- 34 automated tests.

## v0.1.0 — 2026-12-24

- Initial private CLI prototype; 9 automated tests.
