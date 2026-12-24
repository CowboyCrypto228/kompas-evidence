# Kompas Evidence

[Русская версия](README.ru.md) · [Try the live demo](https://cowboycrypto228.github.io/kompas-evidence/)

A local, browser-based research journal and audit tool for family trees in GEDCOM format. It is designed for genealogists who want to inspect what changed before accepting AI-assisted or manual edits.

## Open the application

Try the [live demo](https://cowboycrypto228.github.io/kompas-evidence/) with the built-in fictional example, or download/clone the repository and open **`dist/index.html`** (or use the separately supplied single-file `Kompas-Evidence-v1.0.1-Offline.html`) in a modern desktop browser. Keep the other files in `dist` with it. If your mobile file viewer cannot execute local JavaScript, use a hosted copy of the application if available.

No installation, account, server, or API key is required for the browser application. Start in Tree and journal with the built-in fictional example or your own file. To compare revisions, choose Change audit, select an earlier and later GEDCOM file, and confirm that both files preserve the same individual identifiers.

**Change audit** compares records by their GEDCOM cross-reference IDs. Do not use stable-ID audit when exports may have different IDs; use the separate **Identity matching** workspace instead. It never automatically merges people. The web interface accepts UTF-8 GEDCOM text files up to 8 MiB each; the CLI accepts up to 20 MiB, with additional core limits for decoded text and complex tree structure.


## Identity matching (v0.5)

Choose **Identity matching** to compare two independent GEDCOM exports, including files whose record IDs were reassigned. Open both UTF-8 files or try the entirely fictional matching demo. Candidate pairs are suggested by inspectable record signals (name, birth date/year, place, identifiers and recorded relatives when available); scores order suggestions, not probabilities or verified identities. Conflicts and ambiguity require review. Choose a suggested person or manually select another record, then explicitly confirm each one-to-one pair. A person may remain unmatched; nothing is automatically accepted or merged.

The relationship comparison counts only recorded assertions where **both endpoints** are paired by the researcher. Unmatched relationships in each file are reported separately, not mislabeled as added or removed. The matcher does not rewrite GEDCOM or modify the journal, nor does it prove biological relationships, historical identity or the correctness of a claim. See [matching method and synthetic example](docs/MATCHING-METHOD.md).

Keep mapping exports private: they contain local record IDs and checksums, which guard against accidental file mismatch, not certify the person's identity. No data or search is sent to an external service by the matcher.

## Research tree and journal (v0.4)

**Tree and journal** opens by default. Choose **Create a tree**, **Open your file**, or **Try an example**. Create people, select a root person, and add explicitly asserted parent links. A link may be biological, adoptive, foster, social, step, disputed, or unknown; a label and confidence status are decisions recorded by the researcher, not a genealogical proof. The upward tree displays unknown parent slots, and bounds deep/cyclic/repeated branches.

Import a UTF-8 GEDCOM as research data (imported claims remain hypotheses), or restore an exported journal JSON. Add dated searches, sources, archive references (fond, inventory, case, folio and frames), what was covered or not covered, exact quotations, conflicting arguments, and next actions. Preserve unsuccessful searches and access blockers.

Work is initially kept in memory. Save to this browser explicitly if desired, and export a private JSON backup regularly. This is not encrypted cloud storage, and clearing browser/site data can remove the local copy. The original GEDCOM is unchanged. Journal JSON may include private information, so do not share it with public repositories or other parties unintentionally.

The research-resource catalog provides external links, local search-template generation in alternative names/languages, and a copyable archive request draft. These are not live database connections or an automated archive search. Clicking an external search sends the query to a third party only after confirmation; avoid personal details of living people. The app does not submit archive requests.

## Research navigator (v0.6)

Open **Research navigator** in Tree and journal, or use **Research plan** on a person card. Track manual tasks and archive coverage, including period, historical jurisdiction, place and parish. Record hypotheses separately from tree assertions; editing a hypothesis or marking a task done does not change family links or verify research. The chronology distinguishes historical birth/death data from dates on which you examined documents or logged searches. Only supported explicit dates contribute to its conservative review warnings.

Create up to five manual checkpoints to retain earlier versions of your journal. Restoring one replaces the current journal content while retaining the list of checkpoints; export or create a new checkpoint first if you need to preserve recent changes. A checkpoint can retain people, evidence, and other private data that you later delete from the live journal. Delete unneeded checkpoints separately. The whole JSON backup and explicit browser copy include checkpoints, and neither is encrypted by this app. See [Research navigator method](docs/RESEARCH-NAVIGATOR.md).

## Documents and evidence

Create a document once in the local document library, then link specific excerpts to one or more people or relationships. Keep citations, relevant fragments, arguments, transcription and translation separate from the document's source metadata. Original-review status and relationship status are chosen by the researcher; no automatic verification is performed. Previously confirmed links that lack recorded justification or linked evidence remain unchanged and display a review warning. Version 1 and version 2 journal JSON import into version 3 without dropping supported prior records or statuses.

A local scan viewer opens supported image files in the browser with zoom, rotation and contrast controls. The image is temporary and is **not included** in local storage or journal JSON. Keep the original file separately and reopen as needed. PDF viewing depends on the browser; there is no OCR/HTR.

Select **Change audit** to compare two GEDCOM snapshots. This does not merge the snapshots into the journal.

## What it does

- Identifies added, removed, and unchanged parent–child links.
- Examines how source citations are attached to the relevant events and families.
- Flags obvious structural and chronological issues for review.
- Provides a detailed comparison with filtering and downloadable reports.
- Processes selected inputs in the browser; no family data needs to go to a genealogy service.

**The audit is not genealogical proof.** A citation is a pointer to a source, not a verification of the source's contents. Missing or weakly scoped citations call for further research; they do not prove that a relationship is false. The tool does not automatically contact archives, search for ancestors, authenticate documents, or automatically fix trees. See [format and limitations](docs/FORMAT.md).

## Local search and exports (v0.7)

In **Tree and journal**, open **Search and export** below the startup/save panel. Search people, parent assertions, research entries, documents, evidence excerpts, tasks and hypotheses by name, record ID or text. Select a category to narrow results. Matched text is shown literally; **Open context** navigates to the relevant person, evidence lab or research navigator rather than automatically editing a record. Current records only are searched, not older checkpoint contents. Search terms are not saved or sent to external services.

Choose either an aggregate counts-only JSON or a private current-record CSV for one category. The aggregate does not contain identifiers or free text, but small counts can still reveal information. CSV contains private data and is not a backup; the explicit full JSON in **Save and manage** remains the complete restore format, including any saved checkpoints. The privacy inventory highlights checkpoint copies that may retain previously deleted records. Review before sharing. See [privacy and exports](docs/PRIVACY-EXPORT.md).

## Privacy and safe use

Keep the original files in a private location. Details and exported reports may contain the names and references of living people. Review any report before sharing it. A hosted copy necessarily serves the application files over the web, but selected family-tree files are processed in the page itself. Use the downloadable offline copy when you need an entirely offline workflow.

The built-in examples are fictional. Do not commit real personal data into a public source-code repository.

## Development

The web app is buildless: its source is in `dist/`. No package manager or third-party application runtime is needed. The `examples/` directory contains the same synthetic demonstration data used by the application.

To use the optional command-line interface (Node.js 22 or newer required):

```sh
node scripts/kompas.cjs --help
node scripts/kompas.cjs audit examples/before.ged examples/after.ged --stable-ids
node scripts/kompas.cjs match examples/match-before.ged examples/match-after.ged
npm test
npm run test:ui
npm run check:static
node qa/build-offline.cjs Kompas-Evidence-v1.0.1-Offline.html
```

The v1.0 unified CLI also supports journal validation, summary, search, chronology, and explicitly requested private exports. A local CommonJS API is available via `require("./index.cjs")`; the older CLI entry points remain supported. See the [API and CLI reference](docs/API.md) and [agent integration guide](docs/AGENT-GUIDE.md). No AI service or archive is connected automatically.

The independent-export CLI accepts an optional reviewed `--mapping MAPPING.json` file exported by the app; without it, no matches are confirmed. `--details` reveals potentially private fields. 

The CLI prints aggregate counts by default. Detailed reports contain potentially private information. `--check` returns exit status 1 when the result requires review; invalid input returns 2.

See [QA notes](docs/QA.md) for the verified behavior and any test limitations.

**License:** MIT. Use synthetic examples when discussing bugs or contributions; do not share private research data.
