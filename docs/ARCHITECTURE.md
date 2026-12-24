# Architecture and review

Kompas Evidence is a buildless application. Its scope is **auditing claims**, not proving lineage or reconstructing missing ancestors.

## Components

- `dist/core.js`: parses supported UTF-8 GEDCOM records, constructs asserted parent-role links, compares snapshots by stable cross-reference IDs, and produces review findings. This module is also used by the offline CLI.
- `dist/demo-data.js`: two fictional snapshots from `examples/`. No actual family tree or private record is included.
- `dist/index.html`, `styles.css`, `app.js`: mobile-friendly local browser workflow for selecting files, comparing snapshots, inspecting result details, and exporting reports. The user's inputs do not need any backend.
- `scripts/cli.cjs`: command-line entry point with an explicit stable-ID acknowledgment; default output is aggregate rather than personal details.
- `tests/`: built-in Node test-runner regression cases; use fictional data only.
- `docs/FORMAT.md`: exact data assumptions and interpretation limits.

No client-side framework, dependency installation, network data API, or database is required. Existing GEDCOM files are the source of assertions. These files remain unmodified. Store confidential family records outside the code repository.

## Assertions and evidence

A comparison is meaningful only when both snapshots use the same record identifiers for the same people. It does not attempt to reconcile independently exported or renumbered data. A change is relative to the input files, not to historical facts. In particular, a source citation's presence does not authenticate the underlying document, and an event attached to one family does not transfer citation support to another family.

Review warnings are intentionally conservative. Even when no structural warning is emitted, the underlying assertions require human review; the audit is not a full GEDCOM standards validator. Never use the output to claim that a relationship has been proven.

## Release checklist

1. Run the synthetic tests and CLI example (see README).
2. Verify the browser workflow on narrow and wide views; check Russian and English, demo, filters, reset, stable-ID acknowledgment, and both report formats.
3. Inspect the browser's network requests and source for unauthorized transmission. No private samples are used for testing or source-code distribution.
4. Record exact observed test outcomes and known gaps in `docs/QA.md`. Do not imply browser or device testing that was not performed.
5. Before a public OSS release, obtain the project owner's approval of the license and review the source archive. Do not publish demo audit reports that contain real identities or sensitive source details.

## Contribution direction

Prioritize interoperable GEDCOM parsing, explicit per-family/per-claim evidence context, well-defined tests, accessibility, privacy, and reproducible documentation. Public bug reports should use minimal fictional data. Do not add telemetry or upload selected files.

## Research workspace (v0.3)

The research journal and comparative audit are independent workspaces. The top navigation toggles their views without combining or uploading their data.

- `dist/journal-core.js`: a bounded local model of people, relationship assertions and research entries. It validates structured JSON and imports common GEDCOM individual/family records, preserving cross-reference IDs. Imported relationship status is hypothesis; citation placement is not proof.
- `dist/journal-ui.js`, `dist/journal.css`: ancestor tree with guarded depth and repeated/cyclic branch markers, editable people and parent-role assertions, and a research log attached to a person or a link. Unknown parent slots represent gaps, not invented people. The workspace has explicit local save/restore/delete and export/import of JSON.
- `dist/journal-resources.js`, `dist/journal-resources.css`: manually operated official resources and query preparation. The catalog does not connect to databases or transmit data. An external search is launched only when the user explicitly confirms it.
- `docs/JOURNAL-SCHEMA.md`: structured data format, status meanings, coverage fields and privacy.
- `docs/RESEARCH-SOURCES.md`: manual research destinations and their verification limits.

The user can store a journal copy in the browser only through an explicit save. No shared database, implicit profile synchronization, account access or research automation is implemented. The tool's structured fields support recording source provenance, including archive references and scan coverage, rather than claiming evidence was checked when it was not.

## Evidence laboratory (v0.4)

- Journal schema v2 extends v1 with reusable bibliographic documents and separate evidence attachments to people/relationships, plus manual status explanations. Old research logs and codes stay intact; no converted records, confidence upgrades or inferred identity.
- `dist/evidence-lab.js` and `dist/evidence-lab.css` expose the document library and specific excerpts/arguments in the current research context.
- `dist/scan-viewer.js` and `dist/scan-viewer.css` display a deliberately selected local raster image and provide basic viewing adjustments. Temporary file bytes are not stored in journal exports; the viewer clears when the workspace is replaced. PDF is an explicit local-browser navigation, not an embedded PDF parser.
- `docs/EVIDENCE-SCHEMA.md` documents migration, link validation, deduplication, deletion and provenance-review reminders.

The beginner workflow starts in the research tree, with comparison as a separate workspace. Evidence metadata is saved with the journal using the same explicit local-save or JSON-export path, while selected scan bytes are never automatically included.

## Independent GEDCOM matching (v0.5)

The new matching workspace is separate from stable-ID audit and journal data. `dist/match-core.js` produces bounded, explained candidate rankings from local snapshots, validates explicit one-to-one user selections, and compares only parent-role assertions with both endpoints mapped. Unmapped assertions are reported as excluded, not changes. Private mapping files are returned with signatures as accidental-file mismatch checks, not cryptographic authentication. The user can select another candidate manually. No automated merge, record modification, or claimed identity proof occurs. `scripts/match-cli.cjs` exposes aggregate-only output by default. The independent fictional demo and [matching method](MATCHING-METHOD.md) show tied candidates, conflict signals and excluded assertions.

## Research navigator (v0.6)

Journal schema v3 adds local planning tasks, separate hypotheses, and manual bounded checkpoints. It accepts v1/v2 and preserves existing data. Hypotheses never create relationship assertions automatically. Deleted context references are detached while retaining the research note text; current record deletion does not remove earlier checkpoints. Type-safe chronology in `dist/research-time.js` distinguishes entered birth/death assertions from source-check dates, uses conservative partial-date interval comparisons, and reports review prompts not proof. `dist/research-ui.js` is the interactive local planning workspace. See [navigator schema](RESEARCH-SCHEMA.md) and [research method](RESEARCH-NAVIGATOR.md).

## Local search and privacy exports (v0.7)

`dist/search-core.js` provides bounded literal text search against the current seven journal collections, with case/diacritic folding and explicit field allowlists. It never searches checkpoint snapshots, modifies data or performs network calls. `dist/privacy-core.js` returns fixed-category aggregate counts and a local inventory of retained checkpoints; it also exports a single current collection as private CSV with spreadsheet-formula protection. The counts report contains no user-entered fields but is not a guarantee of anonymity. `dist/search-ui.js` exposes deliberate export actions and navigation to record context; pending unsaved edits must be resolved before export or context changes. See [privacy and export](PRIVACY-EXPORT.md).

## Stable local developer surface (v1.0)

`index.cjs` is the dependency-free CommonJS API exposing the application version and the audit, matcher, journal, chronology, search and privacy modules. Functions operate on supplied strings or structured state; edits are deliberate in-memory mutations. `scripts/kompas.cjs` is the unified CLI; legacy audit/match entry points remain supported. Journal operations validate bounded local UTF-8 inputs. Aggregate output omits record-level fields by default, while full search details, event details, CSV and full migrated/imported JSON are explicitly requested. No CLI operation writes to the input or requires an account or network. See [API and CLI](API.md) and [agent workflow](AGENT-GUIDE.md).

The browser entry point stays a static, dependency-free workbench with three independent workspaces. v1.0 adds focusable main landmarks, keyboard visibility, reduced-motion support and narrower-screen controls without changing research decisions or exporting private data automatically. CI is configured for Node 22 and 24; a local test run does not imply the remote workflow or accessibility on particular devices has been independently exercised.
