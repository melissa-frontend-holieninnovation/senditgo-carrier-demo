#!/usr/bin/env node
// A guide always starts, says something within a second, and does not jump; feedback given in a step stays with that step.
// PLAYWRIGHT_FROM=<package.json with playwright> node tools/guide-start.mjs <page address> [pictures folder] [--starts=10]
// `--starts=10` only presses "Take the tour" ten times in new visits and prints the times. Nothing is sent: the receiver is answered here.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [address, second] = process.argv.slice(2);
const shots = second && !second.startsWith('--') ? second : '';
const starts = Number(/--starts=(\d+)/.exec(process.argv.join(' '))?.[1] || 0);
const base = new URL(address);
const load = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
let playwright;
try { playwright = load('playwright'); } catch { playwright = load('playwright-core'); }
if (shots) mkdirSync(shots, { recursive: true });
const browser = await playwright.chromium.launch({ headless: true, args: (process.env.CHROME_ARGS || '').split(' ').filter(Boolean), ...(process.env.CHROME ? { channel: process.env.CHROME } : {}) });
let bad = 0;
const check = (name, good, more = '') => { if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${more ? ` · ${more}` : ''}`); };

/** Writes down, frame by frame and across pages, what the guide shows after a press. */
const watch = () => {
  const write = (entry) => { const all = JSON.parse(sessionStorage.getItem('check') || '[]'); all.push([Date.now(), ...entry]); sessionStorage.setItem('check', JSON.stringify(all)); };
  addEventListener('click', (event) => { if (event.target.closest?.('[data-sgg]')) write(['press']); }, true);
  let last = '';
  const look = () => {
    const root = document.querySelector('.sgt-root');
    const tip = root && getComputedStyle(root).visibility === 'visible' ? root.querySelector('.sgt-tip--main[data-placed]') : null;
    const card = root?.querySelector('.sgt-card');
    const box = tip?.getBoundingClientRect();
    const now = tip ? `step ${Math.round(box.left)},${Math.round(box.top)}` : card ? `notice ${card.dataset.kind}` : document.querySelector('[data-sgt-opening]') ? 'opening' : 'nothing';
    if (now !== last) write([last = now]);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};
async function visit({ size = [1920, 873], seen = false, hold = [] } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: 'block' });
  await context.addInitScript(watch);
  if (seen) await context.addInitScript(() => localStorage.setItem('sgt:v1:welcome', '1'));
  const sent = [];
  await context.route(/review-feedback-receiver/, (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    if (body.kind !== 'fault') sent.push(body);
    return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', body: JSON.stringify({ receipt: String(body.id).slice(0, 13) }) });
  });
  for (const [what, ms] of hold) await context.route(what, async (route) => { await new Promise((done) => { setTimeout(done, ms); }); await route.continue().catch(() => {}); });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  return { page, sent, close: () => context.close() };
}
const story = async (page) => {
  const all = await page.evaluate(() => JSON.parse(sessionStorage.getItem('check') || '[]'));
  const from = all.findLastIndex((entry) => entry[1] === 'press');
  const after = all.slice(from + 1).map(([time, what]) => [time - (all[from]?.[0] ?? all[0][0]), what]);
  const steps = after.filter(([, what]) => what.startsWith('step'));
  return { after, says: after.find(([, what]) => what !== 'nothing')?.[0] ?? Infinity, step: steps[0]?.[0] ?? Infinity, places: new Set(steps.map(([, what]) => what)).size };
};
const placed = (page) => page.locator('.sgt-tip--main[data-placed]').waitFor();
const openList = async (page) => { await page.getByTestId('account-button').click(); await page.locator('[data-sgt-guides=open]').click(); };
const run = async (name, options, body) => {
  const visitor = await visit(options);
  try { await body(visitor); } catch (error) { check(name, false, error.message.split('\n')[0]); if (shots) await visitor.page.screenshot({ path: join(shots, 'FAIL.png') }).catch(() => {}); }
  await visitor.close();
};

if (starts) {
  let good = 0;
  for (let n = 1; n <= starts; n += 1) {
    await run(`start ${n}`, {}, async ({ page }) => {
      await page.goto(base.href, { waitUntil: 'commit' });
      await page.locator('[data-sgg=take]').click();
      await placed(page);
      const { says, step } = await story(page);
      if (says < 1000) good += 1;
      check(`start ${n}`, says < 1000, `says something after ${says} ms, step 1 after ${step} ms`);
    });
  }
  check(`${good} of ${starts} started`, good === starts);
} else {
  await run('look late', { hold: [[/tour\.css/, 1500]], seen: true }, async ({ page }) => {
    await page.goto(new URL('run-management/order-status/?tour=order-status', base).href, { waitUntil: 'commit' });
    await placed(page);
    await page.waitForTimeout(2300);
    const { places, after } = await story(page);
    check('the first step stands in one place, also when its look comes late', places === 1 && after.every(([, what]) => !what.startsWith('step') || Number(what.split(',')[1]) < 873), JSON.stringify(after));
  });
  await run('page late', { seen: true }, async ({ page }) => {
    await page.goto(base.href, { waitUntil: 'load' });
    await page.context().route(/assets\/index-[\w-]+\.js/, async (route) => { await new Promise((done) => { setTimeout(done, 5000); }); await route.continue().catch(() => {}); });
    await openList(page);
    await page.locator('[data-tour="insight"] [data-sgg]').first().click();
    await page.waitForTimeout(3000);
    if (shots) await page.screenshot({ path: join(shots, 'opening.png') });
    await placed(page);
    const { says, step, after } = await story(page);
    const silent = after.some(([time, what], index) => what === 'nothing' && (after[index + 1]?.[0] ?? time) - time > 1000);
    check('a guide on a slow page says so within a second and is never silent for one', says < 1000 && !silent && step > 3000, JSON.stringify(after));
    check('and never says that it cannot find its control', !after.some(([, what]) => what === 'notice lost'));
  });
  await run('narrow', { size: [390, 844] }, async ({ page }) => {
    await page.goto(base.href, { waitUntil: 'load' });
    await page.locator('[data-sgt-guides=welcome]').waitFor();
    if (shots) await page.screenshot({ path: join(shots, 'welcome-390.png') });
    check('a phone is not offered a guide that cannot start there', !(await page.locator('[data-sgg=take]').count()) && /computer/.test(await page.locator('[data-sgt-guides=welcome]').innerText()));
  });
  await run('feedback in a step', { size: [1280, 720], seen: true }, async ({ page, sent }) => {
    await page.goto(new URL('insight/?tour=insight&step=2', base).href, { waitUntil: 'load' });
    await placed(page);
    await page.locator('.sgt-tip--main [data-sgt=feedback]').click();
    await page.locator('#sgn-note').pressSequentially('About this step');
    const inside = await page.locator('[data-sgn=submit]').evaluate((node) => { const box = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)); });
    check('Submit can be seen and pressed beside a step in a low window', inside);
    if (shots) await page.screenshot({ path: join(shots, 'feedback-step.png') });
    await page.locator('.sgt-tip--main [data-sgt=next]').click();
    await page.waitForFunction(() => window.SenditGoTour.current().step === 3);
    await placed(page);
    await page.waitForTimeout(500);
    const about = await page.locator('.sgn-about').textContent();
    await page.locator('#sgn-who').fill('Smoke');
    await page.locator('[data-sgn=submit]').click();
    await page.waitForFunction(() => /·/.test(document.querySelector('.sgn-panel .sgn-status')?.textContent ?? ''));
    check('the feedback names the step it was written in, although the guide went on', /step 2 of/.test(about) && /2 of 16/.test(sent.at(-1).tourStep) && /Step: 2 of 16/.test(sent.at(-1).text), `${about} | ${sent.at(-1).tourStep}`);
    await page.waitForTimeout(400);
    check('the next feedback is about the step on the screen, and the guide stays there', /step 3 of/.test(await page.locator('.sgn-about').textContent()) && await page.evaluate(() => window.SenditGoTour.current().step) === 3);
  });
}
await browser.close();
process.exit(bad ? 1 : 0);
