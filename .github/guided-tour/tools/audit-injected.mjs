#!/usr/bin/env node
// Runs the demo's public bundle audit on the site as it is published here: the demo plus the guided tour.
//
//   node tools/audit-injected.mjs <site folder> <path to the demo's scripts/audit-public-bundle.mjs>
//
// The demo's own audit stays as it is and still runs on the demo build before publishing. This check runs it again on
// the injected folder and accepts exactly two kinds of finding:
//   - findings for the hosting repository's own sam-review/ folder, which the tour does not ship;
//   - "Unreviewed URL host" for the public feedback form's host in tour/feedback-form.js, only when every address on
//     that host, in every file, is exactly FEEDBACK_FORM_URL and it appears in that one file only.
// Any other finding, a changed form address, or a second address on the form's host fails (exit 1).
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { FEEDBACK_FORM_URL } from '../src/feedback-form.js';

const [siteArg, auditArg] = process.argv.slice(2);
if (!siteArg || !auditArg) {
  console.error('Usage: node tools/audit-injected.mjs <site folder> <audit-public-bundle.mjs>');
  process.exit(2);
}
const site = resolve(siteArg);
const run = spawnSync(process.execPath, [resolve(auditArg), site], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
let report;
try {
  report = JSON.parse(run.stdout);
} catch {
  console.error(`The audit did not report: ${run.stderr.split('\n')[0] || 'no output'}`);
  process.exit(1);
}

const FORM_FILE = 'tour/feedback-form.js';
const formHost = new URL(FEEDBACK_FORM_URL).host;
const problems = [];
const accepted = [];
for (const finding of report.findings || []) {
  const where = finding.slice(finding.lastIndexOf(': ') + 2);
  if (where.startsWith('sam-review/')) {
    accepted.push(`hosting only: ${finding}`);
    continue;
  }
  if (finding === `Unreviewed URL host ${formHost}: ${FORM_FILE}`) continue; // checked below, by address
  problems.push(finding);
}

const onFormHost = (report.literalURLHosts || []).find((entry) => entry.host === formHost);
if (onFormHost) {
  const assets = onFormHost.assets || [];
  if (assets.length !== 1 || assets[0] !== FORM_FILE) problems.push(`the form host appears in ${assets.join(', ')}`);
  for (const file of assets) {
    const source = await readFile(join(site, file), 'utf8');
    const addresses = [...source.matchAll(/(?:https?|wss?):\/\/[^\s"'`)<>]+/gi)].map((m) => m[0]);
    const others = addresses.filter((address) => address !== FEEDBACK_FORM_URL);
    if (!addresses.length) problems.push(`${file}: no form address`);
    if (others.length) problems.push(`${file}: other addresses ${others.join(', ')}`);
  }
  if (!problems.length) accepted.push(`the public feedback form ${FEEDBACK_FORM_URL} in ${FORM_FILE}`);
} else problems.push(`the public feedback form is not in the site (${FORM_FILE})`);

console.log(JSON.stringify({ result: problems.length ? 'FAIL' : 'PASS', files: report.files, accepted, problems }, null, 2));
process.exit(problems.length ? 1 : 0);
