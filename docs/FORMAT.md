# Format, scope and interpretation / Формат и ограничения

Kompas Evidence compares explicit relationship assertions in two GEDCOM snapshots. It does **not** establish parentage, retrieve or authenticate archives, infer identity from names, evaluate DNA, or make historical findings. Its results are an audit trail and a checklist for human research.

## Input and identity

- Input consists of plain-text UTF-8 (including ASCII) GEDCOM snapshots. The browser caps files at 8 MiB and the CLI at 20 MiB. The audit engine also caps each snapshot at 16,000,000 JavaScript string code units, 400,000 lines/nodes, nesting depth 256, and 120,000 cumulative pair–family associations (distinct pairs cannot exceed that). A comparison has a conservative internal work budget and output-detail size budget; highly complex files may be rejected rather than silently truncated. The parser focuses on the common records and structures used in GEDCOM 5.5.1 and 7.0, not on complete conformance to either specification. It is not a replacement for a general-purpose GEDCOM validator.
- Compare two versions of the same tree in the same ID namespace, with record IDs preserved. Cross-reference identifiers (XREFs such as `@I01@`) identify records within a file and are not stable across every import/export. The user must explicitly confirm stability. If software has renumbered or reused IDs, compare exports with known stable IDs instead; do not tick that confirmation speculatively. Even a check for contradictory persistent UIDs cannot prove identity.
- Compare exact ID pairs; equal person names do not imply equal identities. Names are labels for review. Added and removed pairs are measured relative to the two files, not relative to historical truth; unchanged pairs are not validated lineage.
- Stable-ID audit does not align people using names, dates/places, external IDs or DNA. Independent GEDCOM matching is a separate mode with explicitly reviewed pairs. The GEDCOM parsers do not decrypt archives or parse GEDZIP, PDF, images, proprietary genealogy files, or archives with separately linked media. Convert legacy-encoded documents to UTF-8 carefully before use.

## Relationship interpretation

The audit works with `FAM` records and their `HUSB`, `WIFE` and `CHIL` pointers. A child/parent-role record pair may represent a biological, adoptive, foster, social or other claimed relationship. The legacy tags do not prove sex, genetics, legal status or parentage. The `INDI.FAMC.PEDI BIRTH` label, for example, can describe a social family at the time of birth. GEDCOM can also record disputed relationships via `INDI.FAMC.STAT`.

A pair may appear in more than one family. Duplicate instances in different families are not necessarily duplicate people. For pairs present in both snapshots the audit also flags changes to family membership, recognized relationship qualifiers, citation category and collected citation fields (source ID, title, page and scope). These changes do not automatically change the pair’s added/removed/unchanged label. The comparison cannot establish every change to dates, source content, events, siblings, spouses or assertion status. It does not derive new ancestors by transitive inference.

## Citation signals

The labels describe the **placement and resolvability of a citation within the supplied file**, not the reliability of the source or truth of the relationship.

| Code | Meaning in this limited audit |
| --- | --- |
| `family_scoped_event_citation` | Child's birth, christening or adoption event (`BIRT`, `CHR`, `ADOP`) refers to the corresponding family via `FAMC` and directly cites an existing `SOUR` record. Adoption citations scoped explicitly to one spouse role are not counted for the other. Even this signal is not parent-specific proof. |
| `family_citation_only` | Family record directly cites an existing `SOUR` record. Whether it relates to this child or this particular parent is unknown. |
| `unscoped_event_citation` | Child's birth, christening or adoption event directly cites an existing `SOUR` record without a family association. An event explicitly tied to another family is not unscoped support for this family. |
| `no_resolved_citation` | No citation meeting the rules above refers to an existing source record. Evidence may still exist elsewhere, in a note, inline source text, media, another data model or a document not included in the GEDCOM. |

When a pair has several family instances, the displayed signal summarizes the detected citation placement in the order listed above, not the strongest historical evidence. The summary histogram counts newly added pairs only; individual rows show the relevant snapshot’s scope. Removed rows show the earlier snapshot and unchanged rows show the later snapshot. Review every family and source. `SOUR` records can contain unsourced or fictional information, conflicting details, and no actual document. A pointer to an existing source record does not mean that the source is primary, verified, relevant to each parent, or even authentic.

GEDCOM 7 permits a void pointer (`@VOID@`) for deliberately unspecified records. A void source may still have informative text in its `PAGE` field, but it cannot resolve to a source record. Such text is not authenticated or classified as a resolved citation by this audit.

## Warning interpretation

A missing or wrong-type pointer indicates a structural problem to inspect, not an automatically false relationship. Chronology checks are cautious comparisons of usable Gregorian birth years. The parser checks plain four-digit years and simple month/day plus year forms; it ignores approximate dates, ranges, unsupported calendars and unrecognized dates. Multiple conflicting supported exact years are flagged; their evidence is not collapsed to one certain year. Chronology does not infer ages or compare exact day/month order. Chronology warnings are only review leads; a date ordering that would be impossible for biological ancestry may occur in a social or other family model. Cycles in the graph require inspection; unusual non-biological relationships may complicate interpretation.

The report’s chronology and dangling-pointer summary counts concern the later snapshot; issues can include both snapshots and comparison-level warnings. The cycle summary concerns the later snapshot; the earlier cycle state is in report metadata. Check both snapshots before drawing conclusions. The report cannot detect all structural errors or incompleteness. A zero count is not proof of correctness. In particular, notes, aliases, custom extensions, research status tags, media, duplicated or renumbered identities and source-content changes may need separate review.

## Demo

All names, dates, families, and source titles in `examples/before.ged` and `examples/after.ged` are **fabricated test data**, not actual genealogy. The browser's demo loads the same text from `dist/demo-data.js`. Expected pair-level output when IDs are stable:

- 4 added parent-role pairs: one with a family-scoped event citation, one family-only citation, one unscoped event citation, one with no resolved citation;
- 1 removed pair;
- 1 unchanged pair;
- 1 deliberately suspicious birth-year ordering (child @I09@ born 1902, parent-role @I10@ born 1915);
- no dangling pointers, no structural issues, and no cycles.

This demonstrates warning and citation categories, not verified historical conclusions.

## Privacy and safe review

Process local files in the browser; the application must not transmit file contents, retrieve linked URLs/media, or persist genealogy data remotely. Reports with names, record IDs, notes, or source titles can identify people or reveal information about living relatives. Keep them private and share only purpose-limited, checked, consented material. Aggregate counts are not necessarily anonymous. The engine counts recognizable GEDCOM privacy/restriction markers (RESN), but does not automatically anonymize, enforce, or remove restricted records. Treat detailed results as private even when the input has no markers. Never post personal GEDCOM files or reports publicly as test cases. Use the synthetic examples in this repository for reproducible bug reports.

## Normative references

- [FamilySearch GEDCOM 7.0 specification](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html) (record structures, source citations, cross-reference IDs, void pointers, individual events).
- [GEDCOM 5.5.1 with errata](https://gedcom.io/specifications/ged551-with-inline-errata.html) (older common GEDCOM structures).
- [FamilySearch GEDCOM technical FAQs](https://gedcom.io/techfaqs/) (citation placement, parent-child relationships, and ID stability).

## Кратко по-русски

Используйте два снимка **одного** дерева, в которых не изменялись идентификаторы записей. Совпадение имени не доказывает тождество человека; смена ID при экспорте сделает сравнение ненадёжным. GEDCOM 5.5.1 и 7.0 поддерживаются в пределах проверяемых структур, не весь стандарт. Связи между родительскими ролями и ребёнком могут быть биологическими, приёмными, социальными или только предполагаемыми.

Метка источника означает, где в файле найдена ссылка на запись об источнике: в событии ребёнка с указанием семьи (наиболее конкретная структура), в записи семьи, в событии без указания семьи или отсутствует разрешимая ссылка. Ни одна из меток сама по себе не подтверждает родство и не проверяет содержание архивного документа. Неизменившаяся связь также не является подтверждённой. Проверка хронологии и циклов выявляет поводы для ручного анализа, а не выносит окончательный вердикт.

Данные демонстрации целиком вымышлены. Личные GEDCOM и отчёты с именами, ссылками или ID не следует публиковать или использовать как тестовые примеры без соответствующих разрешений. 
