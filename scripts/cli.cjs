#!/usr/bin/env node
'use strict';

/**
 * Private, offline command-line entry point for Kompas Evidence.
 * No network, external dependencies, or persistent data storage.
 */
const { readFileSync, statSync } = require('node:fs');
const { parseArgs } = require('node:util');
const { TextDecoder } = require('node:util');
const KompasCore = require('../dist/core.js');

const HELP = `Usage:
  node scripts/cli.cjs BEFORE.ged AFTER.ged --stable-ids [--details] [--check]

Compares two GEDCOM revisions using existing record IDs.
  --stable-ids  Required: confirm both files preserve IDs for the same people.
  --details     Emit potentially private record identifiers, names and citations.
                Default: only aggregate counts and review flags (not guaranteed anonymous).
  --check       Exit 1 on a result marked review-required (useful in local CI).
  --help, -h    Print this help.

The audit detects changes and integrity warnings; it does not prove genealogy.
Only UTF-8 GEDCOM text is supported. Each file is limited to 20 MiB.
No file is uploaded or modified.
Exit 0: completed; 1: review required in --check mode; 2: invalid input.
`;

const MAX_BYTES = 20 * 1024 * 1024;

function readUtf8(path, which) {
  // Do not include file paths or input fragments in exceptions.
  try {
    const stat = statSync(path);
    if (!stat.isFile() || stat.size > MAX_BYTES) {
      throw new Error('Unsupported file size or type');
    }
    const content = readFileSync(path);
    if (content.length > MAX_BYTES) throw new Error('File exceeds limit');
    // Fatal decoding detects malformed UTF-8 instead of introducing replacement text.
    return new TextDecoder('utf-8', { fatal: true }).decode(content);
  } catch {
    throw new Error(`Cannot read ${which} file as UTF-8 GEDCOM (regular file, max 20 MiB).`);
  }
}

function main(args = process.argv.slice(2)) {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      options: {
        'stable-ids': { type: 'boolean', default: false },
        details: { type: 'boolean', default: false },
        check: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false }
      },
      strict: true,
      allowPositionals: true
    });
  } catch {
    console.error('Invalid arguments. Use --help.');
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  if (!values['stable-ids'] || positionals.length !== 2) {
    console.error('Provide BEFORE and AFTER files and confirm --stable-ids. Use --help.');
    return 2;
  }
  let before, after;
  try {
    before = readUtf8(positionals[0], 'BEFORE');
    after = readUtf8(positionals[1], 'AFTER');
  } catch (err) {
    console.error(err.message);
    return 2;
  }
  let report;
  try {
    report = KompasCore.audit(before, after, { stableIds: true });
  } catch {
    // Core validation may carry an input-dependent message. Avoid printing it
    // to terminals or CI logs: the user can inspect the original files locally.
    console.error('Audit rejected: malformed/unsupported GEDCOM or inconsistent stable record identities.');
    return 2;
  }
  const content = values.details
    ? report
    : {
        summary: report.summary,
        note: 'Counts and citations are review signals, not verified historical facts. Detailed records omitted.'
      };
  console.log(JSON.stringify(content, null, 2));
  return values.check && report.summary.reviewRequired ? 1 : 0;
}

if (require.main === module) process.exitCode = main();
module.exports = { main, MAX_BYTES };
