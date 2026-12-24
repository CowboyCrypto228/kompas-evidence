# Local developer API and CLI (v1.0)

Kompas Evidence runs on local data. The Node.js entry point needs Node.js 22 or later and no additional runtime package or API key. The browser application does not need Node.js. This is a JavaScript module and command-line interface, **not** a hosted web API or an external genealogy search service.

## JavaScript

From the extracted project, use `require('./index.cjs')`. The frozen module exposes `version` (the application version, not the journal format version) and the following modules. Outputs from the API are **not automatically redacted**: most contain record data. Only the explicitly aggregate methods are designed to omit user-supplied record fields.

| Module | Main methods | Purpose |
| --- | --- | --- |
| `audit` | `audit(beforeText, afterText, {stableIds:true})`, `parseGedcom(text, label)` | Compare successive exports with known stable IDs. Returns a report with `summary` and detailed records. The parser covers only supported GEDCOM structures. |
| `match` | `analyze(beforeText, afterText)`, `validateMapping(analysis, mapping)`, `auditConfirmed(analysis, mapping)`, `exportMapping(analysis, mapping)`, `importMapping(analysis, text)` | Generate explainable candidate pairs, validate an explicitly reviewed one-to-one mapping and compare mapped relationships. |
| `journal` | `empty()`, `demo()`, `normalize(object)`, `fromJSON(text)`, `toJSON(state)`, `importGedcom(text)`, `tree(state, rootId?, options?)`, `basisWarnings(state, linkId)` | Local research workspace, validation, migration, tree and evidence review. |
| `researchTime` | `parseDate(text)`, `analyze(state, personId?)` | Conservative date parsing, event timeline, issue and coverage prompts; returns `events`, `issues`, `summary`. |
| `search` | `search(state, query, {type, limit, offset})` | Literal current-record search; returns `{total, results, limit, offset}`. |
| `privacy` | `summary(state)`, `inventory(state)`, `csv(state, type)` | Fixed aggregate counts, retention inventory, private current-record CSV. |

### Journal data and edits

Use `journal.fromJSON(text)` or `journal.normalize(object)` before passing untrusted journal data to analysis or search. Versions 1 and 2 migrate to journal schema **3**; version 3 is current. A GEDCOM import preserves supported assertions as hypotheses. It is not verification of lineage.

The journal module also exports these deliberate in-memory mutations:

- `addPerson`, `addLink`, `addEntry`, `addDocument`, `addEvidence`, `addTask`, `addHypothesis`: `(state, input)` returns the new ID.
- The corresponding `update…` functions take `(state, id, patch)`; `remove…` functions take `(state, id)`. These mutate the supplied state and return it. Confirmed links require a manually provided explanation on new confirmation.
- `setRoot(state, id)`, `createRevision(state, input)`, `deleteRevision(state, id)`, `restoreRevision(state, id)` manage tree context and explicit checkpoints. `createRevision` returns the new checkpoint ID; the other three return the edited state. Use the returned state after restoring a checkpoint; consult the schema for retention/cascade rules.
- `findDuplicateDocument(state, input, omitId?)`, `safeURL(text)`, enum and limit constants support validation. A safe URL is not a verified source or permission to open it.

Make a private copy with `journal.normalize(state)` before edits. A successful mutation does not write a file or database: serialize explicitly with `journal.toJSON(state)`. Checkpoint snapshots remain in full JSON until intentionally deleted. See [v1 fields](JOURNAL-SCHEMA.md), [evidence schema](EVIDENCE-SCHEMA.md), and [v3 research schema](RESEARCH-SCHEMA.md) for fields and supported values.

### Runnable example: fictional data only

Run from the project root:

```js
// Save as demo.cjs beside index.cjs and run: node demo.cjs
const K = require('./index.cjs');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const journal = K.journal.demo();
const backup = K.journal.toJSON(journal);
const restored = K.journal.fromJSON(backup);
const counts = K.privacy.summary(restored);
const results = K.search.search(restored, 'Example', {type: 'people'});
assert.equal(counts.counts.people, 4);
assert.equal(results.total, 4);
console.log({people: counts.counts.people, matchingPeople: results.total});

// The included examples use stable IDs: never assume that for independent files.
const read = path => fs.readFileSync(path, 'utf8');
const report = K.audit.audit(
  read('examples/before.ged'), read('examples/after.ged'), {stableIds: true}
);
assert.equal(report.summary.added, 4);
console.log(report.summary);

// Candidate matches are not confirmed by analysis.
const proposed = K.match.analyze(
  read('examples/match-before.ged'), read('examples/match-after.ged')
);
const unresolved = K.match.auditConfirmed(proposed, []);
assert.equal(unresolved.summary.confirmed, 0);
console.log(unresolved.summary);
```

After a person has independently reviewed an identity pair, the mapping is an array of objects `{beforeId, afterId}`. Do not build it by selecting the top-scoring candidate automatically. Mapping signatures are accidental mismatch guards, not identity attestations. See [matching method](MATCHING-METHOD.md).

## Unified CLI

Run from the extracted project using `node scripts/kompas.cjs`. Use `--help` (or a command's `--help`) for usage and `--version` for the application version.

| Command prefix (after `node scripts/kompas.cjs`) | Standard output |
| --- | --- |
| `audit BEFORE.ged AFTER.ged --stable-ids [--details] [--check]` | Aggregate report by default; complete private audit with details. Only use on exports whose ID namespace is known to be stable. |
| `match BEFORE.ged AFTER.ged [--mapping FILE.json] [--details] [--check]` | Aggregate independent-export report by default; private candidate analysis and report with details. No mapping means no confirmed pairs. |
| `journal validate FILE.json` | JSON `{valid:true,schemaVersion:3,counts,note}`; validates supported structure, not history. |
| `journal summary FILE.json` | Aggregate `privacy.summary`, with fixed count keys and no names, IDs or notes. |
| `journal search FILE.json --query QUERY [--type TYPE] [--limit N] [--offset N] [--details]` | JSON `{total,returned,limit,offset,note}` by default; detailed search result with snippets and IDs only with details. |
| `journal timeline FILE.json [--details]` | JSON `{summary,note}` by default; historical and research event details/issue records with details. |
| `journal csv FILE.json --type TYPE --details` | Private raw CSV with header and CRLF. |
| `journal migrate FILE.json --details` | Complete private journal JSON normalized to schema 3. |
| `journal import-gedcom FILE.ged --details` | Complete private journal JSON from a supported GEDCOM, retaining assertions as hypotheses. |

For search, `TYPE` is `all` (default) or one of `people`, `links`, `entries`, `documents`, `evidence`, `tasks`, `hypotheses`. CSV requires one explicit collection. Search defaults to 25 results, offset 0; page size 1–100 and offset 0–110000 in the CLI. Search is case/diacritic-folded literal AND matching across allowed fields of current records, not checkpoint contents or identity matching. Query length and work are bounded; a blank query returns no matches.

All files must be regular UTF-8 text; journal files have a 64 MiB byte limit and an additional 16 million UTF-16 code-unit format limit. GEDCOM is capped at 20 MiB in the CLI and has further parser/complexity limits; see [format](FORMAT.md). These are format and resource guards, not a promise to accept every file below the byte limit.

JSON/CSV is printed to stdout; the CLI itself writes no input or output files. Exit status **0** means the command completed, **1** is reserved for existing audit/match `--check` review conditions, **2** means invalid command or input. Errors are deliberately generic and do not echo private file paths or query strings. Legacy `scripts/cli.cjs` and `scripts/match-cli.cjs` still work.

```sh
node scripts/kompas.cjs --version
node scripts/kompas.cjs audit examples/before.ged examples/after.ged --stable-ids
node scripts/kompas.cjs match examples/match-before.ged examples/match-after.ged
# These are fictional data; write to a private local location for real inputs.
node scripts/kompas.cjs journal import-gedcom examples/before.ged --details > /tmp/kompas-demo.json
node scripts/kompas.cjs journal validate /tmp/kompas-demo.json
node scripts/kompas.cjs journal summary /tmp/kompas-demo.json
```

## What not to infer

A resolved citation pointer, a candidate score, a clean structural report or a recorded status is not proof that a primary document is genuine or a relationship is correct. A count-only output is not guaranteed anonymous. Even a query typed into a shell may be retained by its history or process logs. Keep private outputs outside shared logs, source control and public reports. The API and CLI do not access archives, send queries, perform OCR, call AI services or change genealogy without an explicit local edit. See [privacy and exports](PRIVACY-EXPORT.md) and [agent guide](AGENT-GUIDE.md).
