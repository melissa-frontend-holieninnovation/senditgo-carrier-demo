import assert from 'node:assert/strict';
import test from 'node:test';
import { composeNote, composeReport, visit, WORDS } from '../src/feedback/core.js';
import { readFileSync } from 'node:fs';
import { BODY_MAX, createSender, tooMany } from '../src/feedback/send.js';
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

/** A browser's store, as the feedback uses it. */
const store = () => {
  const kept = new Map();
  return { get length() { return kept.size; }, key: (index) => [...kept.keys()][index] ?? null, getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => kept.set(name, value), removeItem: (name) => kept.delete(name) };
};

test('a feedback waits for the connection, keeps its number, sends no account, and is forgotten once it is filed', async () => {
  const requests = [];
  let answer = 'offline';
  const localStorage = store();
  const sender = createSender({ crypto, navigator: {}, localStorage, setTimeout: () => 0, clearTimeout: () => {}, fetch: async (url, options) => {
    assert.equal(url, ENDPOINT);
    assert.deepEqual([options.method, options.credentials, options.referrerPolicy], ['POST', 'omit', 'no-referrer']);
    requests.push(JSON.parse(options.body));
    if (answer === 'offline') throw new TypeError('offline');
    return answer === 'filed' ? Response.json({ receipt: requests.at(-1).id.slice(0, 13) }) : new Response(null, { status: answer });
  } });
  const item = { kind: 'note', note: 'Too small', text: 'Feedback:\nToo small', marks: [mark(1)] };
  assert.equal((await sender.send(item)).state, 'saved', 'a lost connection never reads as sent');
  answer = 'filed';
  assert.deepEqual(await sender.flush(true), [requests[0].id.slice(0, 13)]);
  assert.deepEqual([requests[0].id === requests[1].id, localStorage.length], [true, 0]);
  assert.equal((await sender.send({ ...item, note: 'Changed' })).state, 'sent');
  assert.notEqual(requests[1].id, requests[2].id);
  assert.equal(requests[0].site, 'carrier');
  for (const status of [200, 502]) {
    answer = status;
    assert.equal((await sender.send({ ...item, note: `Answer ${status}` })).state, 'saved', 'only a confirmed number reads as sent');
  }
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
  assert.deepEqual([WORDS.en.title, WORDS.en.submit, WORDS.en.tab, WORDS['zh-TW'].tab], ['Feedback', 'Send Feedback', 'Feedback', '意見回饋']);
  for (const words of Object.values(WORDS)) for (const [key, value] of Object.entries(words)) {
    if (typeof value !== 'string') continue;
    assert.doesNotMatch(value, /copy|copied|paste|複製|貼上/i, key);
    assert.doesNotMatch(value, /[这个复记标设关闭输择画区发储时键]/, key);
  }
});

test('a feedback of more than 20,000 characters is sent whole, in English and in Chinese', async () => {
  for (const words of ['The price is missing. '.repeat(1000).trim(), '這裡沒有顯示價格。'.repeat(2400)]) {
    let sent;
    const sender = createSender({ crypto, navigator: {}, localStorage: store(), setTimeout: () => 0, clearTimeout: () => {}, fetch: async (_, options) => {
      sent = options.body;
      return Response.json({ receipt: JSON.parse(sent).id.slice(0, 13) });
    } });
    const text = composeNote(about, Array.from({ length: 8 }, (_, i) => mark(i + 1)), words);
    assert.ok(words.length > 20_000);
    assert.equal((await sender.send({ kind: 'note', note: words, text, marks: [] })).state, 'sent');
    assert.ok(sent.length <= 60_000 && new TextEncoder().encode(sent).length < 200_000, 'within what the receiver takes, in characters and in bytes');
    assert.ok(JSON.parse(sent).text.endsWith(words) && JSON.parse(sent).note === words);
  }
});

test('one that is too long as a whole is not sent, says by how much, and leaves nothing behind', async () => {
  const localStorage = store();
  const sender = createSender({ crypto, navigator: {}, localStorage, setTimeout: () => 0, clearTimeout: () => {}, fetch: () => assert.fail('it was sent') });
  const body = { kind: 'note', note: 'x'.repeat(40_000), text: 'x'.repeat(40_000), marks: [] };
  const answer = await sender.send(body);
  assert.deepEqual([answer.state, answer.over > 9000, localStorage.length], ['tooLong', true, 0]);
  assert.equal(tooMany({ ...body, note: body.note.slice(answer.over), text: body.text.slice(answer.over) }), 0, 'that many fewer characters fit');
  assert.ok(BODY_MAX < 60_000);
});

test('no field for feedback has a limit of its own, and every line that is cut shows its full text', () => {
  const read = (name) => readFileSync(new URL(`../src/feedback/${name}`, import.meta.url), 'utf8');
  assert.deepEqual([...read('tool.js').matchAll(/maxLength[^,\n]*/g)].map(([found]) => found), ['maxLength: 30'], 'only the name');
  assert.doesNotMatch(read('care.js'), /maxLength/);
  assert.doesNotMatch(read('core.js'), /NOTE_MAX|FLAG_MAX/);
  const cut = [...read('style.js').matchAll(/([^{}]+)\{[^{}]*(?:text-overflow:ellipsis|line-clamp)[^{}]*\}/g)].map(([, selector]) => selector.trim());
  assert.deepEqual(cut, ['.sgn-top b', '.sgn-list .sgn-go', '.sgn-list .sgn-flag span:nth-child(2)', '.sgn-chip>span', '.sgn-root .sgn-oldwords'], 'a new cut line needs data-tip in tool.js and a look at tools/feedback-long-text.mjs');
  assert.equal(read('tool.js').match(/'data-tip': ''/g).length, cut.length);
});
