import assert from 'node:assert/strict';
import test from 'node:test';
import { injectTag } from '../tools/lib/site.mjs';

test('the injected page permits only the exact feedback path in addition to the original policy', async () => {
  const page = '<meta http-equiv="Content-Security-Policy" content="connect-src \'self\';"><script type="module" src="/demo/assets/index-1.js"></script>';
  const { html } = injectTag(page);
  assert.match(html, /connect-src 'self' https:\/\/[a-z0-9-]+\.trycloudflare\.com\/feedback;/);
  const { ENDPOINT } = await import('../src/direct-feedback.js');
  assert.ok(html.includes(ENDPOINT));
  assert.equal(injectTag(html).html, html);
});

test('a retry reuses the same payload and anonymous POST, a changed note gets a new id', async () => {
  const { createSender, ENDPOINT } = await import('../src/direct-feedback.js');
  const requests = [];
  const submit = createSender({ crypto, fetch: async (url, options) => {
    assert.equal(url, ENDPOINT);
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.method, 'POST');
    requests.push(JSON.parse(options.body));
    return Response.json({ state: 'received', receipt: '12345678-1234' }, { status: 202 });
  } });
  const text = 'Page: /senditgo-carrier-demo/\nTime: 12:00Z\nFeedback:\n';
  assert.equal((await submit(text + 'test', 'test')).state, 'received');
  await submit(text.replace('12:00', '12:01') + 'test', 'test');
  await submit(text + 'changed', 'changed');
  assert.deepEqual(requests[0], requests[1]);
  assert.notEqual(requests[0].id, requests[2].id);
  assert.equal(requests[0].note, 'test');
});

test('only a confirmed response can say sent', async () => {
  const { createSender } = await import('../src/direct-feedback.js');
  const submit = createSender({ crypto, fetch: async () => Response.json({ state: 'sent', receipt: '12345678-1234' }, { status: 202 }) });
  await assert.rejects(submit('Page: /\nFeedback:\nx', 'x'));
});
