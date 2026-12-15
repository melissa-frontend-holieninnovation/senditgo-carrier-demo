import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const base = process.argv[2];
assert(
  base?.endsWith('/'),
  'Pass the prepared demo URL with a trailing slash.',
);
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({
  viewport: { width: 1440, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
});
const rev = await ctx.request.get(new URL('.upstream-revision', base).href);
assert.equal(rev.status(), 200);
const upstream = (await rev.text()).trim();
assert.match(upstream, /^[a-f0-9]{40}$/);
const p = await ctx.newPage();
const errs = [],
  out = [];
p.on('pageerror', (e) => errs.push(e.name));
p.on('request', (req) => {
  if (
    req.url().includes('sample-review-flag') ||
    req.postData()?.includes('sample-review-flag')
  )
    out.push(req.method());
});
p.setDefaultTimeout(12000);
const go = async (path) => {
  const a = await p.goto(base + path, {
    waitUntil: 'domcontentloaded',
    timeout: 40000,
  });
  assert.equal(a.status(), 200);
  await p.locator('#root > *').first().waitFor();
  await p.waitForTimeout(1000);
};
const host = p.locator('[data-carrier-feedback]');
const btn = (name) => host.getByRole('button', { name, exact: true });
const flag = async () => {
  await btn('⚑ Flag issue').click();
  await host.locator('dialog[open] textarea').first().waitFor();
};
try {
  await go('run-management/order-management/');
  assert.equal(await host.count(), 0);
  await go('run-management/order-management/?feedback=1');
  await flag();
  await btn('Mark a spot').click();
  await p.keyboard.press('Escape');
  await host.locator('dialog[open] textarea').first().waitFor();
  await host
    .locator('textarea')
    .first()
    .fill('sample-review-flag <b>check</b>');
  await btn('Mark a spot').click();
  await p.mouse.click(303, 196);
  assert.match(await host.locator('.where').innerText(), /303, 196/);
  await btn('Close').click();
  const original = p.url();
  await p.evaluate(() =>
    history.replaceState(history.state, '', '?feedback=1&view=list'),
  );
  await flag();
  assert.equal(await host.locator('textarea').first().inputValue(), '');
  await btn('Close').click();
  await p.evaluate(
    (url) => history.replaceState(history.state, '', url),
    original,
  );
  await p.setViewportSize({ width: 1280, height: 800 });
  await flag();
  await btn('Save flag').click();
  await host.locator('article').waitFor();
  assert.equal(await host.locator('article b').count(), 0);
  const peer = await ctx.newPage();
  await peer.goto(base, { waitUntil: 'domcontentloaded' });
  await peer.evaluate(() => {
    const key = 'carrier.demo.review.flags.v1';
    const flags = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(
      key,
      JSON.stringify([
        ...flags,
        {
          ...flags[0],
          id: 'second',
          note: 'sample-review-flag from another tab',
        },
      ]),
    );
  });
  await peer.close();
  await p.bringToFront();
  await btn('Copy for ChatGPT').click();
  assert.match(await host.locator('.status').innerText(), /Notes changed/);
  assert.equal(await host.locator('article').count(), 2);
  p.once('dialog', (d) => d.accept());
  await host.getByRole('button', { name: 'Delete' }).first().click();
  await btn('Copy for ChatGPT').click();
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert(
    copied.includes('sample-review-flag') &&
      copied.includes('303, 196') &&
      copied.includes('1440 × 900') &&
      copied.includes('feedback=1'),
  );
  assert(copied.includes(upstream.slice(0, 9)));
  console.log('Opt-in, pin, save, clipboard, revision and plain text passed');
  await p.keyboard.press('Escape');
  await p.setViewportSize({ width: 390, height: 844 });
  await go('roster/');
  await flag();
  assert.equal(await host.locator('article').count(), 1);
  const rect = await host.locator('dialog[open]').boundingBox();
  assert(
    rect.x >= 0 &&
      rect.x + rect.width <= 390 &&
      rect.y >= 0 &&
      rect.y + rect.height <= 844,
  );
  await btn('Mark a spot').click();
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Enter');
  assert.match(await host.locator('.where').innerText(), /194, 422/);
  await host.locator('textarea').first().fill('sample-review-flag number two');
  await btn('Save flag').click();
  const [dl] = await Promise.all([
    p.waitForEvent('download'),
    btn('Download notes').click(),
  ]);
  const file = readFileSync(await dl.path(), 'utf8');
  assert(file.includes('number two') && file.includes('303, 196'));
  await dl.delete();
  await host.getByRole('button', { name: 'Copy this flag' }).first().click();
  const one = await p.evaluate(() => navigator.clipboard.readText());
  assert(one.includes('number two') && !one.includes('303, 196'));
  await btn('Exit review').click();
  assert.equal(await host.count(), 0);
  await p.reload({ waitUntil: 'load' });
  assert.equal(await host.count(), 0);
  console.log('Narrow Roster, keyboard pin, download, copy one, exit OK');
  await go('insight/?feedback=1');
  await flag();
  assert.equal(await host.locator('article').count(), 2);
  p.on('dialog', (d) => d.accept());
  await host.getByRole('button', { name: 'Delete' }).first().click();
  assert.equal(await host.locator('article').count(), 1);
  await btn('Close').click();
  await p.evaluate(() => (document.documentElement.lang = 'zh-TW'));
  await btn('⚑ 回報問題').click();
  await btn('複製給 ChatGPT').waitFor();
  console.log(
    'Insight, cross-page history, deletion, translation OK',
    errs,
    out,
  );
  assert.equal(out.length, 0);
  assert.equal(errs.length, 0);
} finally {
  await b.close();
}
