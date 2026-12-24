#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { parseArgs, TextDecoder } = require('node:util');
const { version, journal, researchTime, search, privacy } = require('../index.cjs');
const { main: auditMain } = require('./cli.cjs');
const { main: matchMain } = require('./match-cli.cjs');

const types = privacy.TYPES.join('|');
const journalHelp = `Journal commands:
  journal validate FILE.json
  journal summary FILE.json
  journal search FILE.json --query QUERY [--type all|${types}] [--limit 1..100] [--offset 0..110000] [--details]
  journal csv FILE.json --type ${types} --details
  journal timeline FILE.json [--details]
  journal migrate FILE.json --details
  journal import-gedcom FILE.ged --details

Validation checks structure, not historical truth. Search covers current journal
records only, defaults to 25 results and does not search stored checkpoints.
Unless --details is explicit, journal commands emit only aggregate counts or
review indicators, not record fields. Counts are not guaranteed anonymous.
CSV, migrated JSON and GEDCOM import require --details because their contents
are private; use local redirection only if you want to store the output.
Migration preserves supported v1/v2/v3 data; GEDCOM imports are research leads,
not proof of parentage. Full journal JSON can contain retained checkpoints.
Journal files: regular UTF-8 files up to 64 MiB (core limit: 16M characters).
GEDCOM files: regular UTF-8 files up to 20 MiB (stricter engine limits apply).
No file is written, uploaded or modified by this program.
`;
const help = `Kompas Evidence ${version} – local, offline CLI
Usage:
  kompas-evidence --help
  kompas-evidence --version
  kompas-evidence audit BEFORE.ged AFTER.ged --stable-ids [--details] [--check]
  kompas-evidence match BEFORE.ged AFTER.ged [--mapping MAPPING.json] [--details] [--check]
  kompas-evidence journal COMMAND [OPTIONS]

Only explicitly reviewed identities are compared in match. Stable-ID audit
requires confirmation that the IDs refer to the same people across revisions.
Use audit --help or match --help for each command's existing usage and limits.

${journalHelp}
Exit 0: completed; 1: audit/match review required in --check mode;
2: invalid arguments, unreadable or unsupported input, or engine limit.
Without installation, run node scripts/kompas.cjs with the same arguments.
`;

const journalLimit = 64 * 1024 * 1024;
const gedcomLimit = 20 * 1024 * 1024;
const helpOption = { type: 'boolean', short: 'h' };
const detailsOption = { type: 'boolean' };
const typeOption = { type: 'string' };
const schemas = Object.freeze({
  validate: {}, summary: {}, timeline: { details: detailsOption },
  search: { query: typeOption, type: typeOption, limit: typeOption, offset: typeOption, details: detailsOption },
  csv: { type: typeOption, details: detailsOption },
  migrate: { details: detailsOption }, 'import-gedcom': { details: detailsOption }
});
const privateCommands = new Set(['csv', 'migrate', 'import-gedcom']);
const aggregateNote = 'Aggregate counts omit record fields but are not guaranteed anonymous. Review indicators are not verified historical facts.';

function outputJSON(value) {
  process.stdout.write(JSON.stringify(value, null, 2) + '\n');
}
function invalidArguments() {
  console.error('Invalid arguments. Use --help. Explicit --details is required for private CSV, migration and GEDCOM-import output.');
  return 2;
}
function invalidInput() {
  // Never expose source paths, payloads, identifiers, or parser error details.
  console.error('Journal operation rejected: unreadable or unsupported input, invalid structure, or size/work limit exceeded.');
  return 2;
}
function readUtf8(path, maxBytes) {
  // Validate the opened descriptor (rather than checking the path before open).
  // O_NONBLOCK avoids hanging on named pipes where supported, and the bounded
  // read loop prevents a growing file or pseudo-file from bypassing the limit.
  let fd;
  try {
    fd = fs.openSync(path, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK || 0));
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > maxBytes) throw new Error('Unsupported input.');
    const chunks = [];
    let total = 0;
    while (total <= maxBytes) {
      const block = Buffer.allocUnsafe(Math.min(65536, maxBytes + 1 - total));
      const n = fs.readSync(fd, block, 0, block.length, null);
      if (!n) break;
      total += n;
      if (total > maxBytes) throw new Error('Unsupported input.');
      chunks.push(block.subarray(0, n));
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, total));
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
function parseNumber(value, min, max, fallback) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || value.length > 7) throw new Error('Invalid number.');
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error('Invalid number.');
  return n;
}
function isHelp(args) { return args.length === 1 && ['-h', '--help'].includes(args[0]); }
function journalMain(args) {
  if (isHelp(args)) { process.stdout.write(journalHelp); return 0; }
  const [command, ...rest] = args;
  if (!Object.hasOwn(schemas, command)) return invalidArguments();
  if (isHelp(rest)) { process.stdout.write(journalHelp); return 0; }
  let parsed, limit, offset;
  try {
    parsed = parseArgs({args: rest, options: {...schemas[command], help: helpOption}, strict: true, allowPositionals: true, tokens: true});
    const { values, positionals, tokens } = parsed;
    const names = tokens.filter(t => t.kind === 'option').map(t => t.name);
    if (new Set(names).size !== names.length || values.help || positionals.length !== 1) return invalidArguments();
    if (privateCommands.has(command) && !values.details) return invalidArguments();
    if (command === 'csv' && !privacy.TYPES.includes(values.type)) return invalidArguments();
    if (command === 'search') {
      if (values.query === undefined || values.type !== undefined && values.type !== 'all' && !search.TYPES.includes(values.type)) return invalidArguments();
      limit = parseNumber(values.limit, 1, 100, 25);
      offset = parseNumber(values.offset, 0, 110000, 0);
    }
  } catch { return invalidArguments(); }
  const { values, positionals } = parsed;
  try {
    const gedcom = command === 'import-gedcom';
    const raw = readUtf8(positionals[0], gedcom ? gedcomLimit : journalLimit);
    const state = gedcom ? journal.importGedcom(raw) : journal.fromJSON(raw);
    switch (command) {
      case 'validate':
        outputJSON({valid: true, schemaVersion: state.version, counts: privacy.summary(state).counts,
          note: 'The journal passed structural validation and any supported migration. No genealogical claim has been verified.'});
        break;
      case 'summary': outputJSON(privacy.summary(state)); break;
      case 'search': {
        const result = search.search(state, values.query, {type: values.type ?? 'all', limit, offset});
        outputJSON(values.details ? result : {total: result.total, returned: result.results.length, limit: result.limit,
          offset: result.offset, note: aggregateNote});
        break;
      }
      case 'timeline': {
        const report = researchTime.analyze(state);
        outputJSON(values.details ? report : {summary: report.summary, note: aggregateNote});
        break;
      }
      case 'csv': process.stdout.write(privacy.csv(state, values.type)); break;
      case 'migrate': case 'import-gedcom': process.stdout.write(journal.toJSON(state)); break;
    }
    return 0;
  } catch { return invalidInput(); }
}
function main(args = process.argv.slice(2)) {
  if (isHelp(args)) { process.stdout.write(help); return 0; }
  if (args.length === 1 && args[0] === '--version') { process.stdout.write(version + '\n'); return 0; }
  const [command, ...rest] = args;
  if (command === 'audit') return auditMain(rest);
  if (command === 'match') return matchMain(rest);
  if (command === 'journal') return journalMain(rest);
  return invalidArguments();
}

if (require.main === module) process.exitCode = main();
module.exports = Object.freeze({main});
