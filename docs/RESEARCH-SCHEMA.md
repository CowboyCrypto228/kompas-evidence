# Research navigator fields (journal JSON v3)

Version 3 preserves all [v1 journal](JOURNAL-SCHEMA.md) and [v2 evidence](EVIDENCE-SCHEMA.md) fields and existing statuses. It adds three arrays: tasks, hypotheses and revisions. Older JSON imports set these to empty arrays; no research actions or history are invented. Person and relationship IDs remain unchanged.

## Tasks

A task has a unique string id and a nonempty title. Optional fields:

- Context: personId, linkId, hypothesisId. Empty strings allow a general task with no tree context. Nonempty IDs must identify existing records; when personId and linkId are both set, the person is an endpoint of that relationship.
- status: todo, in_progress, blocked or done. priority: low, normal or high.
- modernPlace, historicalPlace, jurisdiction, parish, period, sourceName: researcher-supplied historical geography and source description.
- coverage, unchecked, blockedReason, notes: precisely describe checked pages or collections, gaps, access problems and next steps.

Deleting a person or relationship clears the corresponding optional task/hypothesis context while retaining research text. Deleting a hypothesis clears its ID from associated tasks. Retargeting a relationship with attached research is rejected so notes are not silently reassigned to a different claim.

## Hypotheses

A hypothesis has id, title, optional personId and linkId, claim, argumentsFor, argumentsAgainst, nextStep and notes. status is open, supported, contradicted, dismissed or resolved. These labels are user-selected and never update a person's identity or parentage automatically. Hypotheses remain separate from the existing tree and relationship status.

## Checkpoints

A revision has id, title, createdAt, notes and snapshot. The snapshot is a complete normalized journal v3 at the moment the user explicitly creates it, with an empty revisions array. There are at most five checkpoints. Nested revisions are rejected. Current data plus checkpoints remains subject to the journal's total serialized-size bound; no checkpoint is silently trimmed.

Restoring a checkpoint replaces current state with the selected stored snapshot, retains the current checkpoint list, and requires explicit user confirmation in the UI. Current live changes are not implicitly checkpointed. Before restoring, create a new checkpoint or export the current journal if needed.

**Privacy:** checkpoint snapshots may contain prior personal details that have been removed from current records. A full JSON export or explicitly saved browser copy includes those snapshots. Delete old checkpoints and separately manage earlier exports/browser copies if you intend to remove old data. The application does not encrypt local files or automatically synchronize them.

## Chronology and coverage

The computed navigator output is not persisted as independent historical truth. It separates recorded birth/death facts from dates of research/document checks. See [navigator method](RESEARCH-NAVIGATOR.md) for supported date formats, partial dates, recorded coverage and warning limits.
