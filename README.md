# Kompas Evidence

[Русская версия](README.ru.md)

A local, browser-based research journal and audit tool for family trees in GEDCOM format. It is designed for genealogists who want to inspect what changed before accepting AI-assisted or manual edits.

## Open the application

Extract this archive and open **`dist/index.html`** (or use the separately supplied single-file `Kompas-Evidence-v0.4-Offline.html`) in a modern desktop browser. Keep the other files in `dist` with it. If your mobile file viewer cannot execute local JavaScript, open the application via its hosted private copy instead.

No installation, account, server, or API key is required for the browser application. Start with the built-in fictional demo, or select an earlier and later GEDCOM file. Confirm that both files preserve the same individual identifiers, then run the comparison.

The tool compares records by their GEDCOM cross-reference IDs. Do **not** compare independent exports with different IDs or files from different trees. It does not automatically match people by their names. The web interface accepts UTF-8 GEDCOM text files up to 8 MiB each; the CLI accepts up to 20 MiB, with additional core limits for decoded text and complex tree structure.

## Research tree and journal (v0.4)

**Tree and journal** opens by default. Choose **Create a tree**, **Open your file**, or **Try an example**. Create people, select a root person, and add explicitly asserted parent links. A link may be biological, adoptive, foster, social, step, disputed, or unknown; a label and confidence status are decisions recorded by the researcher, not a genealogical proof. The upward tree displays unknown parent slots, and bounds deep/cyclic/repeated branches.

Import a UTF-8 GEDCOM as research data (imported claims remain hypotheses), or restore an exported journal JSON. Add dated searches, sources, archive references (fond, inventory, case, folio and frames), what was covered or not covered, exact quotations, conflicting arguments, and next actions. Preserve unsuccessful searches and access blockers.

Work is initially kept in memory. Save to this browser explicitly if desired, and export a private JSON backup regularly. This is not encrypted cloud storage, and clearing browser/site data can remove the local copy. The original GEDCOM is unchanged. Journal JSON may include private information, so do not share it with public repositories or other parties unintentionally.

The research-resource catalog provides external links, local search-template generation in alternative names/languages, and a copyable archive request draft. These are not live database connections or an automated archive search. Clicking an external search sends the query to a third party only after confirmation; avoid personal details of living people. The app does not submit archive requests.

## Documents and evidence

Create a document once in the local document library, then link specific excerpts to one or more people or relationships. Keep citations, relevant fragments, arguments, transcription and translation separate from the document's source metadata. Original-review status and relationship status are chosen by the researcher; no automatic verification is performed. Previously confirmed links that lack recorded justification or linked evidence remain unchanged and display a review warning. Version 1 (v0.3) journal JSON imports into version 2 without dropping prior records or statuses.

A local scan viewer opens supported image files in the browser with zoom, rotation and contrast controls. The image is temporary and is **not included** in local storage or journal JSON. Keep the original file separately and reopen as needed. PDF viewing depends on the browser; there is no OCR/HTR.

Select **Change audit** to compare two GEDCOM snapshots. This does not merge the snapshots into the journal.

## What it does

- Identifies added, removed, and unchanged parent–child links.
- Examines how source citations are attached to the relevant events and families.
- Flags obvious structural and chronological issues for review.
- Provides a detailed comparison with filtering and downloadable reports.
- Processes selected inputs in the browser; no family data needs to go to a genealogy service.

**The audit is not genealogical proof.** A citation is a pointer to a source, not a verification of the source's contents. Missing or weakly scoped citations call for further research; they do not prove that a relationship is false. The tool does not automatically contact archives, search for ancestors, authenticate documents, or automatically fix trees. See [format and limitations](docs/FORMAT.md).

## Privacy and safe use

Keep the original files in a private location. Details and exported reports may contain the names and references of living people. Review any report before sharing it. A hosted copy necessarily serves the application files over the web, but selected family-tree files are processed in the page itself. Use the downloadable offline copy when you need an entirely offline workflow.

The built-in examples are fictional. Do not commit real personal data into a public source-code repository.

## Development

The web app is buildless: its source is in `dist/`. No package manager or third-party application runtime is needed. The `examples/` directory contains the same synthetic demonstration data used by the application.

To use the optional command-line interface (modern Node.js required):

```sh
node scripts/cli.cjs examples/before.ged examples/after.ged --stable-ids
node scripts/cli.cjs examples/before.ged examples/after.ged --stable-ids --details
node --test tests/*.test.cjs
node qa/build-offline.cjs Kompas-Evidence-v0.4-Offline.html
```

The CLI prints aggregate counts by default. Detailed reports contain potentially private information. `--check` returns exit status 1 when the result requires review; invalid input returns 2.

See [QA notes](docs/QA.md) for the verified behavior and any test limitations.

**Status:** private prototype; licensing and public repository release should be agreed with the project owner before publication.

## License

MIT — see [LICENSE](LICENSE).
