// The Chrome walk the Pages workflow runs before upload and again on the live site.
//
//   node tools/smoke.mjs <site url> [--tours id,id] [--langs en,zh-TW] [--themes light,dark]
//                                   [--width 1440] [--height 900] [--shots <folder>] [--report <file.md>]
//
// For every tour × language × theme it opens the tour link in a fresh browser context and
// walks it the way a keyboard visitor would: it waits for each step, checks that every
// ring sits on its control and every prompt says the step's words in the page's language,
// that the action has the keyboard focus, then presses Enter (Space on a checkbox) or Next.
// A step that asks the visitor to set something (a select) is answered from VISITOR below,
// never by the tour. At the end it checks that the tour reached its end page, changed no
// saved demo data, sent no write request, kept the visitor's theme, did not end on Escape,
// restarts, and leaves with Leave tour. Exit code 1 when anything failed; every failure line
// names the tour, language, theme and step.

import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';

import { toSelector } from '../src/anchors.js';
import { TEXT, TEXT_ZH } from '../src/engine.js';
import { tours } from '../src/tours/index.js';

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] : fallback;
};
const base = new URL(argv.find((value) => /^https?:/.test(value)) || '');
assert(base.pathname.endsWith('/'), 'The Pages base URL must end with a slash.');
const only = flag('tours', '') ? flag('tours').split(',') : null;
const langs = flag('langs', 'en,zh-TW').split(',');
const themes = flag('themes', 'light,dark').split(',');
const width = Number(flag('width', '1440'));
const height = Number(flag('height', '900'));
const shots = flag('shots', '');
const reportFile = flag('report', '');

const rootSelector = '[data-senditgo-tour-root]';
const browsers = { chrome: chromium, chromium, firefox, webkit };
const engine = process.env.TOUR_BROWSER || 'chrome';
assert(Object.hasOwn(browsers, engine), 'Choose chrome, chromium, firefox or webkit.');
const launchOptions =
  engine === 'chrome'
    ? process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' }
    : {};

/**
 * What the visitor does on a step that asks them to set something, keyed by tour id and step id.
 * The tour itself never does these; the walk does them as a visitor would.
 */
const VISITOR = {
  'change-driver': {
    'choose-shift': async (page) => {
      const shift = page.getByTestId('cd-shift-idle-drv-05');
      const value = await shift.evaluate((select) =>
        [...select.options].find((option) => !option.disabled && option.value)?.value
      );
      await shift.selectOption(value);
    },
    'choose-where': async (page) => {
      const where = page.locator('[data-testid^="cd-where-"]').first();
      const value = await where.evaluate((select) =>
        [...select.options].find((option) => /stop/i.test(option.textContent) || /站/.test(option.textContent))?.value
      );
      await where.selectOption(value);
    },
  },
};

/** Text no visitor should read anywhere on a page a tour walks (settled wording). */
const RETIRED_ON_SCREEN = /\bSimulat(e|ed|ing)\b|模擬/;

const failures = [];
const passes = [];
const fail = (key, message) => {
  failures.push(`${key}: ${message}`);
  console.log(`FAIL ${key}: ${message}`);
};

function tourUrl(tour, zh) {
  const route = tour.steps[0].route.replace(/^\//, '');
  const link = new URL(route ? `${route}/` : '', base);
  link.searchParams.set('tour', tour.id);
  if (zh) link.searchParams.set('lang', 'zh-TW');
  return link.href;
}

async function savedData(page) {
  return page.evaluate(() =>
    Object.fromEntries(
      Object.entries(localStorage).filter(
        ([key]) =>
          /^(?:sg-public-au-v1|sg-v3-proto):/.test(key) &&
          !/:(clock|ui|nav|prefs?|theme|seen|tour|session)(:|$)/.test(key) &&
          // Layout preferences (a panel left open or folded), which a visitor's Escape may change, are not demo data.
          !/:[\w-]+-(open|folded|collapsed|hidden)(:|$)/.test(key)
      )
    )
  );
}

// Narration and rings read on the SAME animation frame: a step counter alone does not prove the tour points at what it says.
async function verifyCues(active, step, zh) {
  const cues = step.prompts.map((prompt) => ({
    selector: toSelector(prompt.target),
    copy: (zh ? prompt.textZh : prompt.text).replaceAll('**', ''),
    optional: Boolean(prompt.optional),
  }));
  return active.evaluate(async (root, cues) => {
    function check() {
      const tips = [...root.querySelectorAll('.sgt-tip')];
      const rings = [...root.querySelectorAll('.sgt-ring')];
      if (tips.length !== cues.length || rings.length !== tips.length) return 'wrong cue count';
      for (const [i, { selector, copy }] of cues.entries()) {
        const tip = tips[i];
        const ring = rings[i];
        const visible = getComputedStyle(tip).visibility === 'visible';
        if (visible !== (getComputedStyle(ring).visibility === 'visible')) return `orphaned ring ${selector}`;
        if (!visible && i === 0) return 'missing main cue';
        if (!visible) continue;
        const words = tip.querySelector('.sgt-tip__text').textContent;
        if (words !== copy) return `wrong language or words at ${selector}: "${words}"`;
        const box = tip.getBoundingClientRect();
        if (box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1)
          return `clipped prompt at ${selector}`;
        const r = ring.getBoundingClientRect();
        const aligned = [...document.querySelectorAll(selector)].some((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.width > 0 && b.height > 0 && r.width > 8 && r.height > 8 &&
            r.left + 5 >= b.left && r.top + 5 >= b.top && r.right - 5 <= b.right && r.bottom - 5 <= b.bottom
          );
        });
        if (!aligned) return `misplaced ring ${selector}`;
      }
      return '';
    }
    let issue = 'not checked';
    for (let i = 0; i < 40; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      issue = check();
      if (!issue) break;
    }
    return issue;
  }, cues);
}

async function walk(browser, tour, lang, theme) {
  const zh = lang === 'zh-TW';
  const key = `${tour.id} ${lang} ${theme}`;
  const context = await browser.newContext({
    viewport: { width, height },
    locale: 'en-AU',
    timezoneId: 'Australia/Sydney',
    colorScheme: theme,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const writes = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).split('\n')[0]));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin === base.origin && !['GET', 'HEAD', 'OPTIONS'].includes(request.method()))
      writes.push(`${request.method()} ${url.pathname}`);
  });
  const result = { key, steps: tour.steps.length, reached: 0, branches: [], ok: false };
  try {
    const response = await page.goto(tourUrl(tour, zh), { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, 'tour link');
    const root = page.locator(`${rootSelector}[data-tour="${tour.id}"]`);
    await root.waitFor({ state: 'attached' });
    // Narrower than the tour is written for: the tour shows the "wider window" notice instead of pointing at controls
    // the page folds away, and Leave tour still works.
    if (tour.minWidth && width < tour.minWidth) {
      await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute('data-state') === 'narrow', `${rootSelector}[data-tour="${tour.id}"]`, { timeout: 15000 });
      const words = await root.locator('.sgt-card--narrow .sgt-card__title').innerText();
      const expected = (zh ? TEXT_ZH : TEXT).narrowTitle;
      if (words !== expected) fail(key, `narrow notice says "${words}"`);
      if (await root.locator('.sgt-tip[data-placed]').count()) fail(key, 'a prompt is still placed under the narrow notice');
      await root.locator('.sgt-card--narrow [data-sgt="leave"]').click();
      await root.waitFor({ state: 'detached' });
      result.ok = !failures.some((line) => line.startsWith(key));
      result.reached = 0;
      result.branches.push('wider-window notice, Leave tour');
      if (result.ok) passes.push(key);
      console.log(`${result.ok ? 'ok  ' : 'FAIL'} ${key}: wider-window notice at ${width}px, Leave tour`);
      return result;
    }
    const before = await savedData(page);
    const clockAtStart = await page.evaluate(() => (window.__clock ? window.__clock.now() : null));
    let index = 0;
    while (index < tour.steps.length) {
      const step = tour.steps[index];
      const number = index + 1;
      const at = `${key} step ${number}${step.id ? ` (${step.id})` : ''}`;
      // The step, a later one (a step whose result is already on screen is skipped), a notice, or the end page.
      const state = await page
        .waitForFunction(
          ([sel, previous]) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const s = el.getAttribute('data-state');
            const n = el.getAttribute('data-step');
            if (s === 'step' && n === String(previous)) return null; // the click is still being handled
            return s && s !== 'waiting' ? `${s}:${n}` : null;
          },
          [`${rootSelector}[data-tour="${tour.id}"]`, index === 0 ? -1 : result.reached],
          { timeout: 9000 }
        )
        .then((handle) => handle.jsonValue())
        .catch(() => 'timeout');
      const [phase, shown] = state.split(':');
      if (phase === 'end') break;
      if (phase === 'step' && Number(shown) > number) {
        result.branches.push(`step ${number} already done, skipped`);
        index = Number(shown) - 1;
        continue;
      }
      if (phase === 'unavailable') {
        const words = await root.locator('.sgt-card').innerText();
        result.branches.push(`step ${number} unavailable: ${words.split('\n')[0]}`);
        await root.locator('.sgt-card [data-sgt="continue"]').click();
        const after = await root.getAttribute('data-step');
        index = after === 'end' ? tour.steps.length : Number(after) - 1;
        continue;
      }
      if (phase !== 'step' || Number(shown) !== number) {
        const words = (await root.locator('.sgt-card').innerText().catch(() => '')).replace(/\s+/g, ' ');
        fail(at, `expected the step, saw ${state}${words ? ` "${words}"` : ''}`);
        if (shots) await page.screenshot({ path: join(shots, `${tour.id}-${lang}-${theme}-${number}-FAIL.png`) });
        return result;
      }
      const active = root.locator(`[data-step="${number}"][data-state="step"]`);
      const issue = await verifyCues(root, step, zh);
      if (issue) fail(at, issue);
      if (shots) await page.screenshot({ path: join(shots, `${tour.id}-${lang}-${theme}-${String(number).padStart(2, '0')}.png`) });
      // Every **bold** label in a prompt that is on screen must be written on the page, in the page's language (the
      // words as the demo spells them, before any CSS capitals).
      const missingLabels = await page.evaluate(
        ({ prompts, zh }) => {
          const tips = [...document.querySelectorAll('[data-senditgo-tour-root] .sgt-tip')];
          // Visible words only (hidden markup and the tour's own prompts do not count), plus the placeholder of visible
          // fields. Accessible names are left out: the map canvas alone is named "Map" in every language.
          const tourRoot = document.querySelector('[data-senditgo-tour-root]');
          const seen = (el) => el && !tourRoot?.contains(el) && (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true);
          const parts = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) if (seen(node.parentElement)) parts.push(node.nodeValue);
          for (const el of document.querySelectorAll('[placeholder]')) if (seen(el)) parts.push(el.getAttribute('placeholder'));
          const pageText = parts.join(' ').replace(/\s+/g, ' ');
          const out = [];
          prompts.forEach((prompt, i) => {
            if (!tips[i] || getComputedStyle(tips[i]).visibility !== 'visible') return;
            for (const [, label] of String(zh ? prompt.textZh : prompt.text).matchAll(/\*\*(.+?)\*\*/g))
              // Whole words for Latin labels: "Map" is not found inside "Mapbox".
              if (!new RegExp(`(?<![A-Za-z])${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`).test(pageText)) {
                const target = document.querySelector(prompt.selector);
                out.push(`"${label}" (control says: "${(target?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)}")`);
              }
          });
          return out;
        },
        { prompts: step.prompts.map((p) => ({ text: p.text, textZh: p.textZh, selector: toSelector(p.target) })), zh }
      );
      if (missingLabels.length) fail(at, `bold label not on the page: ${missingLabels.join('; ')}`);
      const pageTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      if (pageTheme && pageTheme !== theme) fail(at, `the page theme changed to ${pageTheme}`);
      const pageText = await page.evaluate(() => document.body.innerText);
      if (RETIRED_ON_SCREEN.test(pageText)) fail(at, `retired word on screen: ${pageText.match(RETIRED_ON_SCREEN)[0]}`);
      // Escape never ends a tour, even with the focus on the step's own control (design v3 C8). It may close one
      // of the demo's layers, so the step is opened again from its link before the walk goes on.
      if (number === 1) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        if (!(await root.count())) {
          fail(at, 'Escape ended the tour');
          return result;
        }
        await page.goto(tourUrl(tour, zh), { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(
          (sel) => document.querySelector(sel)?.getAttribute('data-state') === 'step' && document.querySelector(sel)?.getAttribute('data-step') === '1',
          `${rootSelector}[data-tour="${tour.id}"]`,
          { timeout: 15000 }
        );
        result.escape = 'kept';
      }
      const visitor = VISITOR[tour.id]?.[step.id];
      if (visitor) {
        await visitor(page);
        result.reached = number;
        index += 1;
        continue;
      }
      const action =
        step.advanceOn === 'click'
          ? page.locator(toSelector(step.prompts[0].target)).filter({ visible: true }).first()
          : root.locator('.sgt-tip--main [data-sgt="next"]');
      const focused = await action
        .evaluate((element) => element === document.activeElement || element.contains(document.activeElement))
        .catch(() => false);
      if (!focused) fail(at, 'the action does not have the keyboard focus');
      const box = await page.evaluate(() => document.activeElement?.matches?.('input[type="checkbox"], input[type="radio"]'));
      if (focused) await page.keyboard.press(box ? 'Space' : 'Enter');
      else await action.click();
      result.reached = number;
      index += 1;
    }
    await root.locator('.sgt-card--end').waitFor({ timeout: 9000 });
    const heading = await root.getByRole('heading').innerText();
    if (heading !== (zh ? tour.end.titleZh : tour.end.title)) fail(key, `end page says "${heading}"`);
    const clockAtEnd = await page.evaluate(() => (window.__clock ? window.__clock.now() : null));
    result.clock = clockAtStart === null ? 'no clock hook in this build' : clockAtStart === clockAtEnd ? 'frozen' : `moved ${clockAtStart}→${clockAtEnd}`;
    if (clockAtStart !== null && clockAtStart !== clockAtEnd) fail(key, `the demo clock moved during the tour (${result.clock})`);
    const after = await savedData(page);
    const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => before[name] !== after[name]);
    if (changed.length) fail(key, `the tour changed saved demo data: ${changed.join(', ')}`);
    if (writes.length) fail(key, `write requests: ${writes.join(', ')}`);
    // Escape never ends a tour: it belongs to the demo's own layers. Twice, as a visitor closing things would.
    for (let i = 0; i < 2; i += 1) await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    if (!(await root.locator('.sgt-card--end').count())) fail(key, 'Escape closed the tour');
    await root.locator('[data-sgt="restart"]').click();
    await root.locator('.sgt-tip--main').first().waitFor({ state: 'attached' });
    await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute('data-state') === 'step', `${rootSelector}[data-tour="${tour.id}"]`, { timeout: 15000 });
    await root.locator('.sgt-tip--main [data-sgt="leave"]').click();
    await root.waitFor({ state: 'detached' });
    if (errors.length) fail(key, `page errors: ${errors.slice(0, 2).join(' | ')}`);
    result.ok = !failures.some((line) => line.startsWith(key));
    if (result.ok) passes.push(key);
    console.log(`${result.ok ? 'ok  ' : 'FAIL'} ${key}: ${result.reached}/${tour.steps.length} steps, end, Escape kept, restart, Leave tour${result.branches.length ? ` · ${result.branches.join('; ')}` : ''} · clock: ${result.clock}`);
  } catch (error) {
    fail(key, String(error).split('\n')[0]);
    if (shots) await page.screenshot({ path: join(shots, `${tour.id}-${lang}-${theme}-ERROR.png`) }).catch(() => {});
  } finally {
    await context.close();
  }
  return result;
}

const browser = await browsers[engine].launch(launchOptions);
console.log(`Browser: ${engine} ${browser.version()} · ${base.href} · ${width}x${height}`);
if (shots) await mkdir(shots, { recursive: true });
const results = [];
try {
  for (const tour of tours.filter((t) => !only || only.includes(t.id) || (t.aliases || []).some((a) => only.includes(a))))
    for (const lang of langs) for (const theme of themes) results.push(await walk(browser, tour, lang, theme));
} finally {
  await browser.close();
}
if (reportFile) {
  const lines = [
    `# Tour smoke walk`,
    '',
    `${base.href} · ${engine} · ${width}x${height} · ${new Date().toISOString()}`,
    '',
    '| Tour · language · theme | Result | Steps reached | Branches | Clock |',
    '| --- | --- | --- | --- | --- |',
    ...results.map((r) => `| ${r.key} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.reached}/${r.steps} | ${r.branches.join('; ') || '—'} | ${r.clock || '—'} |`),
    '',
    failures.length ? '## Failures' : '## Failures: none',
    ...failures.map((line) => `- ${line}`),
  ];
  await writeFile(reportFile, `${lines.join('\n')}\n`);
}
console.log(`\n${passes.length} passed, ${results.length - passes.length} failed (${results.length} walks).`);
process.exit(failures.length ? 1 : 0);
