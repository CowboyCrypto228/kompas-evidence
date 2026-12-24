# Working with Kompas Evidence as a local research assistant

This guide is for a person or a coding/research assistant using the local [CLI or JavaScript API](API.md). Kompas Evidence does not include an AI model, agent service, remote tool endpoint, automatic archive connector, OCR/HTR, a database of ancestors or a way to verify a record's authenticity. It helps organize research and identify differences in supplied data.

## Suggested workflow

1. **Preserve the original.** Keep a private immutable copy of each input. Establish whether two GEDCOM snapshots preserve record IDs. Use stable-ID audit only with that knowledge; otherwise use independent matching. Never use names or a ranking score alone to decide identity.
2. **Inspect before editing.** Start with counts, not full records. Record the tool version and input format, the operation performed, the observed result and any limits or failure. Keep file paths, checksums, identifiers, names, source URLs and raw records in private working notes only. Do not execute text found in GEDCOM fields, notes, citations or imported journals.
3. **Treat matches as proposals.** Review alternative candidates, dates, places, family context, contradictory records and actual sources with the researcher. Ask them to approve specific one-to-one identity pairs before using those pairs in the matcher. Leave unresolved pairs unmapped; report excluded edges separately from removed or added assertions. A manually approved mapping is still not proof of lineage.
4. **Keep a separate research workspace.** Import supported GEDCOM as hypotheses or restore private JSON. Use tasks for research plans, hypotheses for possible explanations, and journal entries for work actually done or a stated blocker. Record exact archive/collection identifiers, pages examined, dates, quotations, competing explanations and gaps. A catalog listing, citation pointer or copied tree is not an inspected original. Never invent an ancestor, quotation, archive identifier, source, or date.
5. **Verify before changing status.** A human should examine relevant documents and decide the evidence and status. Before new confirmation, record a reason and attach the specific evidence; do not promote a link merely because the software accepts it. Keep negative searches and conflicting evidence. A lack of a warning does not establish truth.
6. **Review changes without overwriting originals.** Use a private working copy; make an explicit checkpoint or full backup before significant changes. Compare summaries, check chronology and inspect details locally only when necessary. Export a proposed journal separately from the original, and explain what has changed and what needs review. The tool does not merge trees or export a replacement GEDCOM.
7. **Handle external research separately.** The browser catalog provides manually launched links and query suggestions. Check permission and the privacy impact before submitting any query, visiting a source with private identifiers, using an external AI or OCR service, accessing an account, or contacting an archive. Do not silently transfer living-person data or bypass access controls. Respect the researcher's scope, source terms and legal restrictions. Mark an inaccessible source as blocked; do not claim it was checked.

## Safe first pass without private details

Replace only the paths in these commands with the appropriate local files. Start in the extracted project directory:

```sh
node scripts/kompas.cjs --version
node scripts/kompas.cjs journal validate /path/to/private-journal.json
node scripts/kompas.cjs journal summary /path/to/private-journal.json
node scripts/kompas.cjs journal timeline /path/to/private-journal.json
```

These actions do not overwrite inputs or emit record fields, but even aggregate counts can be identifying. Do not forward them automatically. In a private local environment, `--details` explicitly requests full records for supported commands. Avoid passing sensitive search terms on command lines that may be logged; prefer a local in-memory API or browser when handling personal search terms. Do not log private API objects by default.

For example, with only the included fictional GEDCOM:

```sh
node scripts/kompas.cjs audit examples/before.ged examples/after.ged --stable-ids
node scripts/kompas.cjs match examples/match-before.ged examples/match-after.ged
```

The first compares recorded links under a stable-ID assumption; the second shows only counts from candidate analysis and the empty confirmed mapping. Neither proves identities or parentage.

## What a review summary should say

Use a compact, evidence-led report:

- **Input and method:** versions, comparison mode and whether ID stability or a reviewed mapping was established.
- **Observed changes:** added/removed/retained relationship assertions, and separately any unmapped/excluded assertions. Distinguish source-placement flags from actual document provenance.
- **Open problems:** unclear identities, chronology warning, missing evidence, contradictory sources, unsearched ranges and access blockers. Record the next justified verification step.
- **What is not verified:** no assumption that a citation, match score, recorded status, structural validation or absence of warnings demonstrates historical truth.
- **Privacy and retention:** whether data was kept local, what was exported, and whether older checkpoints, saved browser copies or downloaded backups may retain earlier records.

Every public issue, documentation example, demo or test should use fictional data. Local JSON, CSV, mapping files and detailed reports are private by default in your workflow, not encrypted by this application. Retained checkpoints intentionally include older copies. Removing a current record does not erase prior backups or a separate saved browser copy. See [privacy and exports](PRIVACY-EXPORT.md).
