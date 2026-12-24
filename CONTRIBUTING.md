# Contributing

Kompas Evidence is a local-first research journal and evidence audit tool. Help us improve source traceability, careful GEDCOM interoperability and accessibility.

## Report issues responsibly

- Use the built-in fictional demo or a minimal, synthetic GEDCOM / JSON reproduction.
- Do not attach real family trees, personal documents, living-person details, account tokens, restricted archive scans or sensitive screenshots.
- Include the app version, browser, expected and actual behavior, and reproducible steps.
- A citation or match suggestion is a research lead, not proof of parentage.

## Develop and test

The browser application runs without a build step. Open `dist/index.html`; use Node 22+ and Python 3 to run checks:

```sh
node --test tests/*.test.cjs
node qa/test-ui-mock.cjs
node qa/test-journal-ui-mock.cjs
node qa/test-evidence-ui-mock.cjs
python qa/check-static.py
```

Keep core logic deterministic and independent of browser UI. Add tests for regressions; use fixture records invented for the test. Maintain RU/EN labels, keyboard operation, local-data handling and backward compatibility. For feature changes, explain what data leaves the device (if any). External requests must be opt-in; avoid transmitting names or family records automatically.

Documentation improvements, reproducible bug reports, translations and code contributions are welcome. Open a focused issue or pull request with the reason for each change.
