# Independent GEDCOM comparison

Use independent-export matching when cross-reference IDs (XREFs) may have been reassigned by different software or independent exports. It is different from the stable-ID comparison of successive revisions. Even identical XREF strings in two independent files are not evidence that the enclosed records describe the same person.

## Method

Kompas Evidence presents **candidate pairs** from the two files for the researcher to review. The comparison uses inspectable record attributes such as a name, date, place, identifiers, and relatives' names where available. A name or date may be incomplete, misspelled, translated, copied from another tree, or incorrect. A recorded relative is itself a genealogical assertion and can therefore be mistaken.

The numerical candidate-ranking value is a heuristic, not a probability, proof standard, historical confidence score, or recommendation to merge records. A high-ranking match must still be checked by the researcher against original sources and contextual evidence. A low-ranking, missing, or ambiguous candidate is not proof that the individual is absent from the other file. The researcher may select a different pair, leave a person unmatched, or reject a previously confirmed pair. Multiple candidates with the same attributes must not be automatically resolved.

### Current ranking rules

Name normalization removes case differences, punctuation and Unicode combining marks. It does not perform phonetic matching, translation, automatic transliteration between writing systems, or automatic resolution of different spellings. Multiple recorded names can contribute to a candidate, but the matching name factor is counted once.

| Factor | Weight |
|---|---:|
| Shared UID | +100; +60 if the UID is duplicated |
| Case-insensitive exact name | +40 |
| Normalized name | +35 |
| Same set of name tokens | +30 |
| Shared name token | +10 |
| Exact full birth date | +30 |
| Same birth year | +14 |
| Birth years differ by one | +3, and conflict −10 |
| Same normalized birthplace | +12 |
| Shared recorded relative name | +8 |
| Incompatible recorded UIDs | −100 |
| Conflicting birth years (more than one year apart) | −25 |
| Different exact birth dates within the same year | −12 |
| Different normalized birthplaces | −4 |

These factors are additive, except alternative name factors and date branches are mutually exclusive; a shared relative contributes at most once. Dates that cannot be interpreted conservatively do not supply a direct birth-year factor. Missing values do not constitute contradictions. The index considers up to 200 candidate records per before-person, suppresses overly broad buckets with more than 200 records, and shows only the top five ranked candidates. Large or common-name datasets may consequently miss plausible candidates. The user can inspect any after-person manually. Equal scores are ties, even when displayed in deterministic ID order.

The comparison requires manual one-to-one mappings: each confirmed record can be paired with at most one record in the other file. No records, source citations, journal data or relationship statuses are automatically merged or changed. Mapping-file signatures consist of text length and two noncryptographic checksums of the exact GEDCOM text, and serve as accidental file-mismatch guards only; they are not cryptographic attestations of identity or accuracy.

## Relationship differences

Results compare recorded parent-role relationships **only when both endpoints are included in the researcher-confirmed mapping**. A relationship is retained if both mapped endpoints have the same direction of assertion in both files, added if recorded only in the second file, or removed if recorded only in the first file. It is excluded from comparison if either endpoint is unmatched.

An excluded edge is counted separately, not called removed or added. A recorded parent role does not establish biological parentage, and a difference between exported assertions does not prove that either export is wrong. This matched-subset comparison is not a complete comparison of all record details, family group structures, sources or historical evidence.

## Synthetic demonstration

The two files (`examples/match-before.ged`, `examples/match-after.ged`) are completely invented. All personal names, dates, place labels and relationships are fictitious and are here only to demonstrate software behavior.

| First-file record | Second-file candidate | Purpose |
|---|---|---|
| `@A1@` Nira Velthorn | `@B701@` | Stable attributes, different XREF |
| `@A2@` Tovan Velthorn | `@B702@` | Stable attributes, different XREF |
| `@A3@` Alwen Velthorn | `@B703@` | Retained parent roles |
| `@A4@` Mera Stoneweft | `@B704@` | Removed parent role |
| `@A5@` Dorin Ashmere | `@B705@` | Added parent role |
| `@A6@` Iven Mossvale | `@B706@` and `@B707@` | Deliberately equally plausible candidates; leave unresolved |
| `@A7@` Sera Brookfern | `@B708@` | Shared name/place but conflicting birth year; leave unresolved |

After manually confirming only the first five pairs above, expected counts are **5 confirmed pairs, 2 retained relationships, 1 removed, 1 added, 1 first-file edge excluded and 2 second-file edges excluded**.

The example demonstrates the mechanics of the local comparison. None of its candidate pairs or relationships are assertions about real people.

## Privacy and limits

Both selected GEDCOM files are processed in the browser session. The candidate identifiers, names and matching work may contain confidential information. Do not share the input files or private mapping on public forums or GitHub; use the synthetic examples to report a bug. No source or records are queried from an external database by the matcher. A manual mapping is a researcher choice, not an externally verified result.
