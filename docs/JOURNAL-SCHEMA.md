# Research workspace JSON (legacy version 1)

The v0.4 application imports this format and migrates it to version 2. See [evidence schema](EVIDENCE-SCHEMA.md) for the new optional document library and attachment model; v0.3 fields are retained.

The research workspace stores the user's own statements, evidence notes, unsuccessful searches, and open questions. It is separate from the original GEDCOM comparison. It does not confirm claims on behalf of the researcher. The user selects the relationship status after checking evidence.

A journal export contains the entire working dataset: **names, dates, relationship claims, archival references, quotations, URLs and notes may all be private**. It is intended for local backup and restoration, not public sharing.

## Top-level structure

```json
{
  "version": 1,
  "rootId": "fictional-1",
  "people": [
    {
      "id": "fictional-1",
      "name": "Fictional Example",
      "birthDate": "1901",
      "birthPlace": "Fictional place",
      "deathDate": "",
      "notes": "Synthetic data only"
    },
    {
      "id": "fictional-2",
      "name": "Other Example",
      "birthDate": "1870",
      "birthPlace": "",
      "deathDate": "",
      "notes": ""
    }
  ],
  "links": [
    {
      "id": "claim-1",
      "childId": "fictional-1",
      "parentId": "fictional-2",
      "role": "Parent role from a family story",
      "kind": "unknown",
      "status": "hypothesis",
      "notes": "Need independent archival evidence."
    }
  ],
  "entries": [
    {
      "id": "search-1",
      "personId": "fictional-1",
      "linkId": "claim-1",
      "sourceName": "Fictional register index",
      "url": "",
      "archive": "Example archive",
      "fund": "Fictional A",
      "inventory": "1",
      "case": "2",
      "folio": "3",
      "frames": "1–12",
      "coverage": "Index and legible entries examined",
      "unchecked": "Damaged or unexamined pages",
      "checkedDate": "2026-12-01",
      "outcome": "negative",
      "quotation": "",
      "notes": "An unsuccessful search is not proof of absence.",
      "argumentsFor": "",
      "argumentsAgainst": "No match in the checked index.",
      "nextTask": "Review corresponding records.",
      "query": "Fictional name variants; 1900–1902"
    }
  ],
  "importWarnings": []
}
```

All example content is fabricated.

## Fields and validation

- `version`: integer 1. `rootId`: null or an existing person ID.
- `people`, `links` and `entries`: arrays. IDs are nonempty strings (up to 160 UTF-16 code units); a given ID must be unique inside its own array. GEDCOM cross-reference IDs, such as `@I123@`, may be preserved.
- `link` connects an asserted child role to a parent role. Both IDs must refer to existing people. A relationship kind is one of `unknown`, `biological`, `adoptive`, `foster`, `social`, `step`, `disputed`. The role label is free text.
- Relationship status is one of `confirmed`, `probable`, `hypothesis`. Imported GEDCOM assertions always start with hypothesis status; neither a pointer nor a citation authenticates a record.
- Journal entry outcome is one of `positive`, `negative`, `conflict`, `blocked`, `planned`. It is a user-described search outcome, not an automatic confidence score.
- Every entry must have at least one valid context: a `personId` or `linkId`. When both are present, the person must be an endpoint of the link. Missing optional text fields are normalized to empty strings; fields generally accept up to 8,000 UTF-16 code units.
- `frames`, `coverage`, and `unchecked` distinguish a limited sampled/index review from full review of a book. Preserve which pages, frames, fields and locations were examined. For missing data or access blocks, use outcome `blocked`; a blank citation is not evidence.
- `importWarnings`: optional array of plain objects with `code`, `recordId`, `targetId` strings.
- The journal caps the number of people, links and entries, and the serialized size. Large unsupported input fails safely rather than silently truncating the working dataset.

Use confirmed status only when the user has reviewed an appropriate document or other sufficient sources. A negative search should record actual examined coverage and known omissions, rather than treating all unexamined records as checked. An existing or imported tree is not evidence of historical truth.

## Privacy

The website serves its application files, but the workspace is processed locally in the browser. User data should not be placed in the source repository or demo. Local browser storage, if enabled explicitly, is specific to that browser/origin and does not replace a user-maintained JSON backup. Opening an external link is a deliberate navigation and may expose its URL to the receiving service. An explicitly launched search submits the query to that service. No outside accounts, scraping or archive requests are performed by the app.
