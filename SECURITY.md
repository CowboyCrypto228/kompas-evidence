# Security and privacy

Do not include personal family information, private research journals, access credentials, or exploitable security details in a public issue. If GitHub private vulnerability reporting is enabled, use it; otherwise first contact the repository maintainer through a private channel to agree on a safe reporting method.

Report the affected version, impact, minimal fictional reproduction, and suggested mitigation. Avoid testing against other people's data or accounts.

The application processes the currently selected family data locally. Explicitly saved browser data and exported JSON are not encrypted by the app. A scan is session-only; keep originals privately. The application does not authenticate historical records.

The CLI and module perform local processing without automatic network calls. CLI reports omit record-level fields by default, but aggregate counts are not guaranteed anonymous; `--details` and many programmatic API calls return private data. File paths or search arguments may be captured by the caller's shell history, logs or external tooling. Do not send real research material as diagnostic output.

Checkpoint snapshots and full JSON/browser saves can retain earlier records after those records are deleted from the current journal. Delete unneeded checkpoints and manage backups and saved browser copies separately. CSV exports include private fields; quoting and formula safeguards are not guarantees of safe behavior in every spreadsheet application. A deliberate external navigation or submitted query is outside the local processing boundary. See [privacy and exports](docs/PRIVACY-EXPORT.md) and [local assistant workflow](docs/AGENT-GUIDE.md).
