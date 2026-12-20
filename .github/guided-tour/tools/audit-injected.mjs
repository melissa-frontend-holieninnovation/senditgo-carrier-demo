#!/usr/bin/env node
// Runs the demo's public bundle audit on the site as it is published here: the demo plus the guided tour.
//
//   node tools/audit-injected.mjs <site folder> <path to the demo's scripts/audit-public-bundle.mjs>
//
// The demo's own audit stays as it is and still runs on the demo build before publishing. This check runs it again on
// the injected folder and accepts only the following findings:
//   - findings for the hosting repository's own sam-review/ folder, which the tour does not ship;
//   - "Unreviewed URL host" for the public feedback form's host in tour/feedback-form.js, only when every address on
//     that host, in every file, is exactly FEEDBACK_FORM_URL and it appears in that one file only.
//   - the one pinned feedback address in its sender and the injected pages’ connect-src, with the full legacy list intact.
// Any other finding, a changed form address, or a second address on the form's host fails (exit 1).
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import { ENDPOINT } from '../src/direct-feedback.js';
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
const host = new URL(ENDPOINT).host;
if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/feedback$/.test(ENDPOINT)) problems.push('Unexpected feedback address');
const mapSources = JSON.parse(await readFile(join(dirname(resolve(auditArg)), 'mapbox-connect-sources.json'), 'utf8'));
const policy = ["'self'", 'blob:', 'data:', ...mapSources, ENDPOINT].sort().join(' ');
const reviewed = new Set();
for (const file of (report.literalURLHosts || []).find((item) => item.host === host)?.assets || []) {
  const source = await readFile(join(site, file), 'utf8');
  if (source.split(host).length !== 2 || !source.includes(ENDPOINT)) {
    problems.push(`unexpected intake host usage in ${file}`);
  } else if (file === 'tour/direct-feedback.js') {
    if (source !== await readFile(new URL('../src/direct-feedback.js', import.meta.url), 'utf8')) problems.push('sender mismatch');
  } else if (file.endsWith('.html') && source.includes('data-senditgo-tour')) {
    const actual = source.match(/connect-src ([^;"]+)/)?.[1].trim().split(/\s+/).sort().join(' ');
    if (actual !== policy) problems.push(`unexpected feedback policy in ${file}`);
  } else problems.push(`intake host outside the sender or injected policy: ${file}`);
  reviewed.add(file);
}
if (!reviewed.has('tour/direct-feedback.js') || !reviewed.has('index.html')) problems.push('missing intake sender or policy');
for (const finding of report.findings || []) {
  const where = finding.slice(finding.lastIndexOf(': ') + 2);
  if (reviewed.has(where) && (finding === `Unreviewed URL host ${host}: ${where}` ||
      (where.endsWith('index.html') && finding === `Unexpected public connect-src policy: ${where}`))) continue;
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
