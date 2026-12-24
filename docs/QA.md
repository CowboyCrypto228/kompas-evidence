# QA notes — Kompas Evidence v0.4

All automated checks below use fictional records. No real family files, research logs or credentials are included in the application or source archive.

## Release verification (2026-12-24)

- `node --test tests/*.test.cjs` — current run: **70/70 passing** on Node.js 24.24.0. Existing comparison/CLI: 34 tests for stable IDs, UID conflicts, malformed records, sources, relationship changes, chronology, disputed links, cycles, pointer integrity, resource bounds and aggregate reports. Journal: 22 tests for model construction/mutation, evidence attachment, JSON roundtrip/validation, deletion/cascades, ancestor graph cycles/deep/repeated paths, GEDCOM import, relationship/evidence context, adverse inputs and import caps. Evidence: 14 tests for v1 migration, document deduplication and edits, shared attachments, reference validation, safe cascades, manual status reason, warnings, and bounds.
- Original synthetic audit demo still returns **4 added, 1 removed, 1 retained, 1 chronology warning, no dangling pointers or cycles**; one added pair in each source-signal category. CLI still exits 1 for this review-required example.
- `node qa/test-ui-mock.cjs` and the same command with the offline HTML argument — original audit DOM test-double workflow passes: custom file reads, stable-ID opt-in, demo, filtering, locale change, summary/detail/CSV export, clear, malformed input, drag/drop, literal hostile text and spreadsheet formula escaping. The suite additionally verifies workspace switching, journal default startup/no remount, language forwarding, local query generation, declined external search causing no navigation and confirmed search yielding exactly one expected external URL. External navigation is intercepted; no search is actually executed by tests.
- `node qa/test-journal-ui-mock.cjs` — journal/resource script state-flow test passes: synthetic demo/tree, manual person and parent creation and negative check, literal hostile text, JSON export/import/rollback, explicit save/restore/delete local copy, confirmation refusal, locale switching, no implicit writes or navigation and explicit external query consent.
- `node qa/build-offline.cjs` — single-file edition assembles eight classic scripts and five stylesheets in order. CSP hashes inline asset bytes and prohibits connections.
- `python3 qa/check-static.py --offline ../Kompas-Evidence-v0.4-Offline.html` — HTML IDs/references, local asset list, viewport metadata, Node script syntax, common network/storage/HTML injection sinks and offline CSP hash integrity. The only localStorage allowance is the journal UI module, whose storage behavior is reviewed separately. Static checks are not a formal security proof.

- `node qa/test-evidence-ui-mock.cjs` — integrated journal/evidence DOM test-double checks cover document creation and reuse, relationship-specific excerpts, literal hostile text, manual status retention, version 1 JSON migration and review reminder, no implicit save or navigation. Local scan viewer checks cover local signature sniffing, image rendering controls, replacement/clear revocation, and explicit local PDF opening. No file writes or external requests are executed by the test.

## Independent review and corrections

The v0.2 engine and audit were preserved. v0.4 adds a separate document library and evidence attachments with v0.3-to-v0.4 schema migration, manual status reasoning and local scan viewing. No actual image bytes are retained in either JSON or local storage. The new journal core, tests, UI and resources were developed separately and cross-reviewed. A regression preventing link-only evidence from being silently reassigned to different people was corrected. The journal UI guards destructive replacements and unsaved form edits, invalidates stale asynchronous import reads after changes, and does not mark data saved just because a download was requested. Explicit local save/restore/delete and JSON export are separate actions. Imported GEDCOM assertions remain hypotheses; a citation is not proof of kinship.

Rendering of user fields uses textContent/DOM; external user-entered URLs are limited to HTTP(S), and query navigation requires a visible confirmation. Resource catalog links are ordinary external navigation, not database integrations. The program makes no background search requests. Local browser copies are not encrypted by the application, and exports can contain sensitive personal information. Treat both as private. Only fictional fixtures and authored source files are packaged.

## Verification limits

DOM test doubles exercise selected script flows, not real CSS layout, platform-native file pickers, clipboard permissions, download completion, CSP enforcement, dialogs, or Safari behavior. Live browser and mobile checks remain separate. Archive service access and coverage can change; the catalog does not guarantee access, historical accuracy, identity matching, or proof. The local image viewer opens supported raster images; PDF viewing depends on the browser. OCR/HTR and automatic document verification are not implemented.

Reproduce from the project directory:

```sh
node --test tests/*.test.cjs
node qa/build-offline.cjs
python3 qa/check-static.py --offline ../Kompas-Evidence-v0.4-Offline.html
node qa/test-ui-mock.cjs
node qa/test-ui-mock.cjs ../Kompas-Evidence-v0.4-Offline.html
node qa/test-journal-ui-mock.cjs
node qa/test-evidence-ui-mock.cjs
python3 qa/package.py ../Kompas-Evidence-v0.4.0.zip
```

The package script has a strict release-file allowlist and validates ZIP CRC. It excludes workspace data, previous backups, hosting configuration, credentials, and unrelated files.
