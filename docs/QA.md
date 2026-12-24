# QA notes — Kompas Evidence

All automated checks below use fictional records. No real family files, research logs or credentials are included in the application or source archive.

## Baseline verification (v0.4, 2026-12-24)

- `node --test tests/*.test.cjs` — v0.4 baseline: **70/70 passing** on Node.js 24.24.0. Existing comparison/CLI: 34 tests for stable IDs, UID conflicts, malformed records, sources, relationship changes, chronology, disputed links, cycles, pointer integrity, resource bounds and aggregate reports. Journal: 22 tests for model construction/mutation, evidence attachment, JSON roundtrip/validation, deletion/cascades, ancestor graph cycles/deep/repeated paths, GEDCOM import, relationship/evidence context, adverse inputs and import caps. Evidence: 14 tests for v1 migration, document deduplication and edits, shared attachments, reference validation, safe cascades, manual status reason, warnings, and bounds.
- Original synthetic audit demo still returns **4 added, 1 removed, 1 retained, 1 chronology warning, no dangling pointers or cycles**; one added pair in each source-signal category. CLI still exits 1 for this review-required example.
- `node qa/test-ui-mock.cjs` and the same command with the offline HTML argument — original audit DOM test-double workflow passes: custom file reads, stable-ID opt-in, demo, filtering, locale change, summary/detail/CSV export, clear, malformed input, drag/drop, literal hostile text and spreadsheet formula escaping. The suite additionally verifies workspace switching, journal default startup/no remount, language forwarding, local query generation, declined external search causing no navigation and confirmed search yielding exactly one expected external URL. External navigation is intercepted; no search is actually executed by tests.
- `node qa/test-journal-ui-mock.cjs` — journal/resource script state-flow test passes: synthetic demo/tree, manual person and parent creation and negative check, literal hostile text, JSON export/import/rollback, explicit save/restore/delete local copy, confirmation refusal, locale switching, no implicit writes or navigation and explicit external query consent.
- `node qa/build-offline.cjs` — single-file edition assembles the previous eight classic scripts and five stylesheets for that baseline in order. CSP hashes inline asset bytes and prohibits connections.
- `python3 qa/check-static.py --offline ...` — HTML IDs/references, local asset list, viewport metadata, Node script syntax, common network/storage/HTML injection sinks and offline CSP hash integrity. The only localStorage allowance is the journal UI module, whose storage behavior is reviewed separately. Static checks are not a formal security proof.

- `node qa/test-evidence-ui-mock.cjs` — integrated journal/evidence DOM test-double checks cover document creation and reuse, relationship-specific excerpts, literal hostile text, manual status retention, version 1 JSON migration and review reminder, no implicit save or navigation. Local scan viewer checks cover local signature sniffing, image rendering controls, replacement/clear revocation, and explicit local PDF opening. No file writes or external requests are executed by the test.

## Previous independent review and corrections

The v0.2 engine and audit were preserved. v0.4 adds a separate document library and evidence attachments with v0.3-to-v0.4 schema migration, manual status reasoning and local scan viewing. No actual image bytes are retained in either JSON or local storage. The new journal core, tests, UI and resources were developed separately and cross-reviewed. A regression preventing link-only evidence from being silently reassigned to different people was corrected. The journal UI guards destructive replacements and unsaved form edits, invalidates stale asynchronous import reads after changes, and does not mark data saved just because a download was requested. Explicit local save/restore/delete and JSON export are separate actions. Imported GEDCOM assertions remain hypotheses; a citation is not proof of kinship.

Rendering of user fields uses textContent/DOM; external user-entered URLs are limited to HTTP(S), and query navigation requires a visible confirmation. Resource catalog links are ordinary external navigation, not database integrations. The program makes no background search requests. Local browser copies are not encrypted by the application, and exports can contain sensitive personal information. Treat both as private. Only fictional fixtures and authored source files are packaged.

## Verification limits

DOM test doubles exercise selected script flows, not real CSS layout, platform-native file pickers, clipboard permissions, download completion, CSP enforcement, dialogs, or Safari behavior. Live browser and mobile checks remain separate. Archive service access and coverage can change; the catalog does not guarantee access, historical accuracy, identity matching, or proof. The local image viewer opens supported raster images; PDF viewing depends on the browser. OCR/HTR and automatic document verification are not implemented.

## Matching verification (v0.5)

- Final test run: **86/86 passing** (70 prior + 16 independent-matching core/CLI tests). The complete four DOM test-double suites pass.

- Independent cross-review corrected bounded profile/key/relative-name processing, actual matcher factor labels and error localization, disclosure of omitted suggestions/structural issues and stale overlapping mapping reads.
- The matcher DOM test double checks synthetic demo with no implicit matches, candidate and manual confirmation/decline, audit exclusions, private export/import and stale-read guard including overlapping import rollback, clear consent, literal hostile markup, RU/EN, and no implicit storage/navigation.
- Static validation verifies eleven scripts and six stylesheets; the one-file build includes their seventeen exact CSP hashes. This is not a test of browser-native file access, download completion or CSP enforcement in a specific browser.

The independent-export mode does not reuse stable-ID assumptions. It offers candidate rankings using inspectable attributes and conflict flags without automatically confirming identity, then compares the subset of recorded parent-role edges whose endpoints were explicitly mapped. Excluded edges remain unresolved. Tests exercise independent IDs, ambiguity and unsupported dates, manual one-to-one mapping, stale mapping files, hostile text, bounded candidate generation, read-only CLI and synthetic demo counts.

The independent matcher has a separate workspace. The audit and journal retain their existing state when switching among the three workspaces. The original audit DOM test checks journal default startup and third-workspace lazy mount, no remounting, language forwarding and return to the existing audit. The source package includes no private file or history.

## Research navigator verification (v0.6)

- Final test run: **102/102 passing** (86 prior + 16 research, migration and chronology tests). All five DOM test-double suites pass.
- Version 1 and 2 journals migrate to version 3 while retaining previous tree entries, sources, status, documents and evidence; tasks, hypotheses and checkpoints are isolated. The tests cover reference validation and detachment after deleting linked objects, immutable checkpoint snapshots, bounded history, explicit restoration, malformed/over-limit imports, and preservation of prior privacy protections.
- Chronology checks explicit Gregorian year/month/day intervals conservatively. Research checks are shown separately from historical births and deaths. Warnings are review prompts, not historical proof; no live research runs or automated family-tree changes occur.
- The new research UI mock exercises isolated hypotheses, manual plans and coverage, chronology, checkpoint creation and consent/refusal of restoration, overlap with an unfinished research draft during asynchronous import, old JSON migration, literal hostile markup, and no implicit persistence or external navigation.
- The journal disclosure mounts once and retains the research view across ordinary journal edits. Research drafts are guarded on context change, language change, full save/export and state replacement; restoration resets current lab/scan and selected context after validation, without silently deleting earlier checkpoints. Full JSON and explicit local save include all checkpoints, which can contain data removed from the live journal.

Static verification checks thirteen scripts and seven stylesheets, and their twenty exact offline CSP hashes. The DOM mocks are controlled execution test doubles, not proof of actual browser layout, operating-system dialogs or native file behavior.

To reproduce the current release checks without replacing earlier release artifacts:

```sh
checkdir="$(mktemp -d)"
npm test
npm run test:ui
node qa/build-offline.cjs "$checkdir/Kompas-Evidence-Offline.html"
python3 qa/check-static.py --offline "$checkdir/Kompas-Evidence-Offline.html"
node qa/test-ui-mock.cjs "$checkdir/Kompas-Evidence-Offline.html"
python3 qa/package.py "$checkdir/Kompas-Evidence.zip"
```

The package script has a strict release-file allowlist and validates ZIP CRC. It excludes workspace data, previous backups, hosting configuration, credentials, and unrelated files.
## Search and privacy verification (v0.7)

- **115/115 unit tests passing**, including the previous 102 and 13 new current-record search and privacy tests; all existing UI DOM suites plus new search UI and its integrated journal flow.
- Checks cover literal Unicode/hostile input and bounded searches, current-record categories, pagination, related context, exclusion of checkpoint text, migration, fixed aggregate counts, CSV quoting/formula safeguards, private export consent, unsaved-form blocking, explicit navigation, replacement reset and locale. No implicit browser storage or external navigation observed in the DOM doubles.
- Static checks verify the 16 scripts/8 styles, strict no-connect CSP, syntax, offline content hashes and common unsafe sinks. DOM doubles are not native browser or mobile-layout tests; actual browser, file chooser and download behavior require independent testing.

## Stable local API and unified CLI verification (v1.0)

- Final local verification on **Node.js 24.24.0**: **125/125 automated tests passed** (115 earlier tests plus 10 public API/CLI tests), with no failures, skips or cancellations.
- The new tests cover the package entry point and version, stable-ID opt-in and independent mapping behavior, journal schema validation/migration, aggregate privacy, explicit detailed search/CSV/JSON output, checkpoint/status retention, search pagination, strict options, malformed UTF-8/JSON, file-type and size limits, private/error output boundaries, and supported GEDCOM import without modifying the input. The boundary-sized journal serialization roundtrip is included.
- All six DOM test-double suites and the original audit workflow in the single-file offline HTML passed. Three workspace main landmarks have keyboard-accessible skip targets; UI changes improve focus indicators, reduced-motion handling, touch targets and long-text wrapping. The test doubles exercise behavior, not real device layout, browser-native file dialogs, screen readers or WCAG conformance.
- Static validation passed for all 16 scripts and eight stylesheets; all 24 offline CSP hashes matched the inlined assets. The CSP prohibits network connections. These checks are not a formal proof of isolation.
- Unified CLI synthetic smoke tests passed for version, audit, independent matching, GEDCOM import, journal validate/summary/search/timeline/CSV/migrate, and validation of the migrated JSON. A synthetic import was byte-for-byte identical after normalization and export. No real family data was used.
- GitHub CI is configured to run the full unit suite, the six DOM suites, static and offline checks, and synthetic CLI smoke tests under Node.js 22 and 24. Only the local Node.js 24 run is claimed here; a remote CI result and native-browser/mobile testing are separate.
- The local API and CLI do not implement remote AI, OCR, automatic archive search, proof verification or automatic tree merging. Earlier schemas and legacy command entry points remain supported. See [API/CLI](API.md) and [agent guide](AGENT-GUIDE.md).

## Matching status locale correction (v1.0.1)

- Independent matching success and error notices now render in the currently selected Russian/English locale, including after asynchronous reads finish. Switching language preserves the notice type, review state and manually confirmed mappings; the matching engine and source inputs are unchanged.
- The existing matching DOM suite adds bidirectional language-switch assertions for transient feedback and asynchronous read errors. It retains mapping confirmation, refusal, rollback, literal markup and zero implicit storage/navigation coverage.
- Final local verification on Node.js 24.24.0: **125/125 automated tests passed**, all six DOM suites passed, static source and offline checks passed with all 24 CSP asset hashes verified, and the offline audit DOM workflow passed. CLI version output is 1.0.1. No native browser, mobile or remote CI result is implied by these tests.
