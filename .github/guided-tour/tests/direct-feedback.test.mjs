import assert from 'node:assert/strict';
import test from 'node:test';
import { composeNote, composeReport, visit, WORDS } from '../src/feedback/core.js';
import { createSender } from '../src/feedback/send.js';
import { ENDPOINT, FLOWS } from '../src/feedback/site.js';
import { injectTag } from '../tools/lib/site.mjs';

const about = { page: '/roster/', section: 'Roster', language: 'en', theme: 'light', width: 1440, height: 900, release: 'index-a', time: '2026-12-24T10:00Z', system: 'Chrome 1', device: 'desktop', lines: ['Tour: roster'] };
const mark = (n) => ({ n, kind: 'button', text: '', path: '/roster/', section: 'Roster', at: 0, scroll: 0, tall: 1, x: 10, y: 20, w: 30, h: 40, selector: '[data-testid="roster-view"]', film: '', part: 'roster-view' });

test('the injected page permits only the exact feedback path in addition to the original policy', () => {
  const page = '<meta http-equiv="Content-Security-Policy" content="connect-src \'self\';"><script type="module" src="/demo/assets/index-1.js"></script>';
  const { html } = injectTag(page);
  assert.ok(html.includes(`connect-src 'self' ${ENDPOINT};`));
  assert.equal(injectTag(html).html, html);
});

test('a retry keeps the number and sends no account, a changed feedback gets a new number', async () => {
  const requests = [];
  let online = false;
  const send = createSender({ crypto, fetch: async (url, options) => {
    assert.equal(url, ENDPOINT);
    assert.deepEqual([options.method, options.credentials, options.referrerPolicy], ['POST', 'omit', 'no-referrer']);
    requests.push(JSON.parse(options.body));
    if (!online) throw new TypeError('offline');
    return new Response(null, { status: online === 'refused' ? 502 : 200 });
  } });
  const item = { kind: 'note', note: 'Too small', text: 'Feedback:\nToo small', marks: [mark(1)] };
  await assert.rejects(send(item), 'a lost connection never reads as sent');
  online = true;
  assert.equal(await send(item), requests[0].id.slice(0, 13));
  await send({ ...item, note: 'Changed' });
  assert.equal(requests[0].id, requests[1].id);
  assert.notEqual(requests[1].id, requests[2].id);
  assert.equal(requests[0].site, 'carrier');
  online = 'refused';
  await assert.rejects(send({ ...item, note: 'Refused' }), 'only a filed feedback reads as sent');
});

test('several marks are one feedback; a marked control is named by its safe id', () => {
  const text = composeNote(about, [mark(1), mark(2)], '1 hides 2');
  assert.match(text, /Tour: roster\n/);
  assert.match(text, /Marked: 2\n1 Button · Roster · .*part roster-view/);
});

test('a flow is one report with its steps, flags and the screens not reached', () => {
  const plan = FLOWS.find((item) => item.id === 'carrier-day');
  const flow = { id: plan.id, name: plan.name[0], steps: [], flags: [], gone: [], goneFlags: {}, created: '', time: '' };
  for (const screen of ['Home', 'Route Planning']) visit(flow, { screen, path: `/${screen}/`, visit: flow.steps.length }, plan.steps, screen, '');
  flow.flags.push({ number: 1, id: 'f', stepId: flow.steps[0].id, toStepId: flow.steps[1].id, reason: 'lost-place', note: 'Where now?', marks: [] });
  const text = composeReport(flow, about, FLOWS);
  assert.match(text, /^Flow: Plan and send a day \| 2 steps/);
  assert.match(text, /1 > 2 F1 Lost my place: Where now\?/);
  assert.match(text, /Not reached: Order Management, Run Sheets, Order Status/);
});

test('words: English and Taiwan Chinese have the same keys, and nobody is asked to copy or paste', () => {
  assert.deepEqual(Object.keys(WORDS['zh-TW']).sort(), Object.keys(WORDS.en).sort());
  assert.deepEqual([WORDS.en.title, WORDS.en.submit, WORDS.en.tab, WORDS['zh-TW'].tab], ['Submit feedback', 'Submit feedback', 'Feedback', '意見回饋']);
  for (const words of Object.values(WORDS)) for (const [key, value] of Object.entries(words)) {
    if (typeof value !== 'string') continue;
    assert.doesNotMatch(value, /copy|copied|paste|複製|貼上/i, key);
    assert.doesNotMatch(value, /[这个复记标设关闭输择画区发储时键]/, key);
  }
});
