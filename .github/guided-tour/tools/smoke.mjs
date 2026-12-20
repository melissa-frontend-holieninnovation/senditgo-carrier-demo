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

import { ENDPOINT } from '../src/direct-feedback.js';
import { toSelector } from '../src/anchors.js';
import { PUBLIC_LOCALES, speaksChinese, TEXT, TEXT_ZH } from '../src/engine.js';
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
  // Replan Orders (design v4): the two steps that ask for Cmd or Ctrl held. A keyboard press cannot hold the
  // modifier on a map marker, so the walk clicks with Meta (Cmd) as a Mac visitor would; the step moves on by itself.
  'replan-orders': {
    'select-route': async (page) => {
      await page.locator('[data-testid="map-driver"][data-driver-uid="drv-03"]').click({ modifiers: ['Meta'] });
    },
    'add-target': async (page) => {
      await page.locator('[data-testid="map-stop"][data-stop-id="48212-s6"]').click({ modifiers: ['Meta'] });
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
  // `zh-TW` opens the tour link with lang=zh-TW. While the demo is English only (PUBLIC_LOCALES), that is an old link:
  // the walk then expects English everywhere, a page marked English and no language button.
  const legacyZh = lang === 'zh-TW';
  const zh = legacyZh && speaksChinese(tour);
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
    const response = await page.goto(tourUrl(tour, legacyZh), { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, 'tour link');
    const root = page.locator(`${rootSelector}[data-tour="${tour.id}"]`);
    await root.waitFor({ state: 'attached' });
    if (legacyZh && !zh) {
      await page.waitForFunction((sel) => document.querySelector(`${sel} .sgt-tip--main, ${sel} .sgt-card`), rootSelector, { timeout: 15000 }).catch(() => {});
      const seen = await page.evaluate((sel) => ({
        lang: document.documentElement.lang,
        button: document.querySelectorAll(`${sel} [data-sgt="language"]`).length,
        address: new URL(location.href).searchParams.get('lang'),
      }), rootSelector);
      if (!/^en\b/.test(seen.lang)) fail(key, `an old lang=zh-TW link leaves the page marked "${seen.lang}"`);
      if (seen.button) fail(key, 'the tour offers a language button');
      if (seen.address) fail(key, `the address still carries lang=${seen.address}`);
    }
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
      // The demo's Flag button (design v4 §2) is for the team, never for a tour: the showcase build hides it unless the
      // link asks for ?flag=1, which no tour link does.
      // calibration (16 Dec 2026): adding flag=1 to tourUrl turned every step red; restored byte-identical (cmp).
      if (await page.locator('[data-testid="flag-button"]').isVisible().catch(() => false)) fail(at, 'the Flag button is on screen');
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

async function checkFeedbackTab(page, step) {
  const buttons = page.locator('[data-ink-root] .sgn-bar button');
  await buttons.first().waitFor({ state: 'visible', timeout: 5000 });
  assert.deepEqual(await buttons.allTextContents(), ['Feedback'], step);
}

async function persistentFeedback(browser) {
  const key = 'Feedback stays visible';
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-AU', timezoneId: 'Australia/Sydney' });
  const page = await context.newPage();
  const branches = [];
  const check = async (step) => {
    await checkFeedbackTab(page, step);
    branches.push(step);
  };
  try {
    await page.goto(base.href, { waitUntil: 'load' });
    await check('plain link');
    await page.locator('.sgn-bar button').click();
    await page.locator('[data-ink-root] [data-sgn="close"]').click();
    await check('Close');
    await page.evaluate(() => sessionStorage.setItem('sg-ink', 'off'));
    await page.reload({ waitUntil: 'load' });
    await check('reload with stored off');
    await page.goto(new URL('run-management/route-planning/?ink=false', base).href, { waitUntil: 'load' });
    await check('navigation with ink=false');
    await page.goto(tourUrl(tours[0], false), { waitUntil: 'load' });
    const leave = page.locator(`${rootSelector} [data-sgt="leave"]:visible`).first();
    await leave.waitFor({ timeout: 30000 });
    await check('tour entry');
    await leave.click();
    await page.locator(rootSelector).waitFor({ state: 'detached' });
    await check('tour exit');
    passes.push(key);
    console.log(`ok   ${key}: ${branches.join(', ')}`);
  } catch (error) {
    fail(key, `${branches.length} checks passed, then ${String(error).split('\n')[0]}`);
  } finally {
    await context.close();
  }
  return { key, ok: branches.length === 6, reached: branches.length, steps: 6, branches };
}

/**
 * With the optional tool turned on in its own browser context, the tool keeps out of the tour's way as the tour moves:
 * the open panel never takes a click meant for a new step's highlighted control, not even for a frame, and a prompt
 * that lands on the tool's tab moves the tab up its rail instead of hiding it. Small window, dark system.
 * calibration (19 Dec 2026): with the panel placed only by its 400 ms timer the two step changes intercepted 13
 * frames each and the tab stayed under the prompt on Roster step 5; the observer version reads 0 and clear.
 */
async function optionalToolKeepsClear(browser) {
  const key = 'optional tool on';
  const problems = [];
  const cases = [['order-status', 1], ['roster', 2]];
  for (const [id, from] of cases) {
    const tour = tours.find((t) => t.id === id);
    if (!tour) continue;
    const context = await browser.newContext({ viewport: { width: 1280, height: 600 }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: 'dark' });
    const page = await context.newPage();
    try {
      const link = new URL(tourUrl(tour, false));
      link.searchParams.set('step', String(from));
      link.searchParams.set('ink', 'true');
      await page.goto(link.href, { waitUntil: 'load' });
      await page.waitForSelector(`${rootSelector}[data-state="step"] .sgt-tip[data-placed]`, { timeout: 30000 });
      await page.waitForSelector('[data-ink-root] .sgn-bar button', { timeout: 15000 });
      await page.waitForTimeout(800);
      const startedAt = await page.getAttribute(rootSelector, 'data-step');
      if (startedAt !== String(from)) throw new Error(`opened at step ${startedAt}, not ${from}`);
      await page.locator('[data-ink-root] .sgn-bar button').first().click();
      await page.waitForTimeout(500);
      await page.evaluate((previous) => {
        const frames = [];
        window.__toolFrames = frames;
        const start = performance.now();
        const sample = () => {
          const root = document.querySelector('[data-senditgo-tour-root]');
          const panel = document.querySelector('[data-ink-root] .sgn-panel');
          if (root?.dataset.state === 'step' && Number(root.dataset.step) !== previous && panel && !panel.hidden) {
            const a = panel.getBoundingClientRect();
            const hit = [...root.querySelectorAll('.sgt-ring')].map((n) => n.getBoundingClientRect()).some((r) => {
              const x = Math.max(a.left, r.left), y = Math.max(a.top, r.top);
              const w = Math.min(a.right, r.right) - x, h = Math.min(a.bottom, r.bottom) - y;
              return w > 8 && h > 8 && Boolean(document.elementFromPoint(x + w / 2, y + h / 2)?.closest('[data-ink-root]'));
            });
            frames.push(hit);
          }
          if (performance.now() - start < 1500) requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }, from);
      await page.locator(`${rootSelector} .sgt-tip[data-placed] [data-sgt="next"]`).first().click();
      await page.waitForTimeout(1600);
      const frames = await page.evaluate(() => window.__toolFrames);
      if (!frames.length) problems.push(`${id} ${from} to ${from + 1}: the next step was not drawn`);
      const hits = frames.filter(Boolean).length;
      if (hits) problems.push(`${id} ${from} to ${from + 1}: the open panel took the highlighted control's clicks for ${hits} frame(s)`);
      if (id === 'roster') {
        // Step 5 of Roster puts its prompt over the tab's usual place at this size.
        link.searchParams.set('step', '5');
        await page.goto(link.href, { waitUntil: 'load' });
        await page.waitForSelector(`${rootSelector}[data-state="step"] .sgt-tip[data-placed]`, { timeout: 30000 });
        await page.waitForTimeout(1200);
        const tab = await page.evaluate(() => {
          const buttons = [...document.querySelectorAll('[data-ink-root] .sgn-bar button')].filter((n) => n.getClientRects().length);
          return {
            step: document.querySelector('[data-senditgo-tour-root]')?.getAttribute('data-step'),
            buttons: buttons.map((n) => n.textContent),
            hidden: buttons.filter((n) => {
              const b = n.getBoundingClientRect();
              return !document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('[data-ink-root]');
            }).map((n) => n.textContent),
          };
        });
        if (tab.step !== '5') problems.push(`roster 5: opened at step ${tab.step}`);
        else if (tab.buttons.length !== 1 || tab.buttons[0] !== 'Feedback')
          problems.push(`roster 5: expected only Feedback, saw ${tab.buttons.join(', ') || 'no buttons'}`);
        else if (tab.hidden.length) problems.push(`roster 5: a prompt hides the tab (${tab.hidden.join(', ')})`);
      }
    } catch (error) {
      problems.push(`${id}: ${String(error).split('\n')[0]}`);
    } finally {
      await context.close();
    }
  }
  // Route Planning at a 1024 px window (the editor marks itself keep-clear): the open panel stays usable, narrower if it
  // must, and never covers the editor. Red on the 340 px-only panel, which folded there when no map took the space.
  {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: 'dark' });
    const page = await context.newPage();
    try {
      const link = new URL('run-management/route-planning/', base);
      link.searchParams.set('ink', 'true');
      // The longer Traditional Chinese labels while the demo offers them; English otherwise (PUBLIC_LOCALES).
      if (PUBLIC_LOCALES.includes('zh-TW')) link.searchParams.set('lang', 'zh-TW');
      await page.goto(link.href, { waitUntil: 'load' });
      await page.waitForSelector('[data-testid="rp-edit-region"]', { timeout: 30000 });
      await page.click('[data-testid="rp-edit-region"]');
      await page.waitForSelector('[data-ink-root] .sgn-bar button', { timeout: 15000 });
      await page.locator('[data-ink-root] .sgn-bar button').first().click();
      await page.waitForTimeout(1200);
      const r = await page.evaluate(() => {
        const panel = document.querySelector('[data-ink-root] .sgn-panel');
        if (!panel || panel.hidden) return { folded: true };
        const p = panel.getBoundingClientRect();
        const covered = [...document.querySelectorAll('[data-keep-clear]')].map((n) => n.getBoundingClientRect()).reduce((s, k) => s + Math.max(0, Math.min(p.right, k.right) - Math.max(p.left, k.left)) * Math.max(0, Math.min(p.bottom, k.bottom) - Math.max(p.top, k.top)), 0);
        return { folded: false, covered: Math.round(covered), width: Math.round(p.width) };
      });
      if (r.folded) problems.push('route planning 1024: the panel folded instead of standing beside the editor');
      else if (r.covered) problems.push(`route planning 1024: the panel covers the editor (${r.covered} px²)`);
    } catch (error) {
      problems.push(`route planning 1024: ${String(error).split('\n')[0]}`);
    } finally {
      await context.close();
    }
  }
  if (problems.length) fail(key, problems.join('; '));
  else {
    passes.push(key);
    console.log(`ok   ${key}: panel and tab stay clear of a moving tour (Order Status 1 to 2, Roster 2 to 3, Roster 5) and stand beside the Route Planning editor at 1024 px`);
  }
  return { key, ok: !problems.length, reached: problems.length ? 0 : 3, steps: 3, branches: ['panel on a step change', 'tab under a prompt'] };
}

// Never submit a smoke note to a live intake. Cover acknowledgement, confirmed retry, and form fallback.
async function interceptFeedback(context) {
  await context.addInitScript((endpoint) => {
    const fetch = window.fetch.bind(window);
    window.__feedbackPosts = [];
    window.fetch = (url, options) => {
      if (String(url) !== endpoint) return fetch(url, options);
      window.__feedbackPosts.push(JSON.parse(options.body));
      if (window.__offlineFeedback) return Promise.resolve(new Response(null, { status: 429 }));
      if (window.__dropped) return Promise.reject(new TypeError('response lost'));
      if (window.__delay) return new Promise((resolve) => {
        window.__ack = () => resolve(Response.json({ state: 'received', receipt: '12345678-1234' }, { status: 202 }));
      });
      const first = window.__feedbackPosts.length === 1;
      return Promise.resolve(Response.json({ state: first ? 'received' : 'sent', receipt: '12345678-1234' }, { status: first ? 202 : 200 }));
    };
  }, ENDPOINT);
  await context.route('https://*.trycloudflare.com/**', (route) => route.abort());
}

async function deliveryOutcomes(browser) {
  const key = 'Feedback delivery';
  const problems = [];
  for (const mode of ['dropped', 'delay']) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-AU' });
    await interceptFeedback(context);
    await context.addInitScript((mode) => {
      window['__' + mode] = true;
      window.__opened = window.__copies = 0;
      window.open = () => { window.__opened++; };
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { window.__copies++; } } });
    }, mode);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    try {
      await page.goto(base.href, { waitUntil: 'load' });
      const tab = page.locator('.sgn-bar button');
      await tab.click();
      const note = page.locator('#sgn-note');
      const submit = page.locator('[data-sgn="submit"]');
      const status = page.locator('.sgn-status');
      const form = page.locator('[data-sgn="form"]');
      await note.fill('original draft');
      await submit.click();
      if (mode === 'delay') {
        await page.waitForFunction(() => window.__ack !== undefined);
        await note.press('End');
        await note.press('X');
        assert.equal(await note.inputValue(), 'original draft', 'draft changed in flight');
        assert.equal(await page.locator('.sgn-modes button:enabled').count(), 0);
        await page.evaluate(() => window.__ack());
        await page.getByText('Feedback received. · 12345678-1234', { exact: true }).waitFor();
        await note.fill('edited draft');
        assert.equal(await status.textContent(), '', 'stale receipt on edit');
      } else {
        await page.waitForFunction(() => window.__feedbackPosts.length === 2);
        assert.match(await status.innerText(), /delivery unconfirmed.*duplicate/i);
        assert.equal(await submit.innerText(), 'Retry');
        assert.equal(await form.isVisible(), true);
        assert.deepEqual(await page.evaluate(() => [window.__opened, window.__copies]), [0, 0]);
        await page.evaluate(() => { window.__dropped = false; });
        await submit.click();
        await page.getByText('Thanks, feedback sent. · 12345678-1234', { exact: true }).waitFor();
        const posts = await page.evaluate(() => window.__feedbackPosts);
        assert.deepEqual(posts, [posts[0], posts[0], posts[0]]);
        await page.evaluate(() => { window.__dropped = true; });
        await note.fill('another draft');
        await submit.click();
        await form.waitFor();
        await page.locator('[data-sgn="close"]').click();
        await tab.click();
        assert.equal(await form.isVisible(), false, 'stale form on reopen');
      }
    } catch (error) {
      problems.push(`${mode}: ${String(error).split('\n')[0]}`);
    } finally {
      await context.close();
    }
  }
  if (problems.length) fail(key, problems.join('; '));
  else {
    passes.push(key);
    console.log(`ok   ${key}: same-id retry, no duplicate, locked draft and receipt reset`);
  }
  return { key, ok: !problems.length, reached: 2 - problems.length, steps: 2, branches: ['dropped', 'delay'] };
}

async function optionalToolSave(browser) {
  const key = 'optional tool save';
  const problems = [];
  const link = new URL('', base);
  for (const withSaver of [false, true]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: 'light' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.origin });
    await interceptFeedback(context);
    await context.addInitScript(() => {
      window.__opened = [];
      window.open = (url, target, features) => { window.__opened.push([String(url), target, features]); return null; };
    });
    if (withSaver)
      await context.addInitScript(() => {
        window.__savedNotes = [];
        window.__sgtSave = (data) => { window.__savedNotes.push(data); return Promise.resolve({ receipt: 'smoke-receipt' }); };
      });
    const page = await context.newPage();
    try {
      await page.goto(link.href, { waitUntil: 'load' });
      await page.waitForSelector('[data-ink-root] .sgn-bar button', { timeout: 30000 });
      await page.locator('[data-ink-root] .sgn-bar button').first().click();
      const labels = await page.locator('[data-ink-root] .sgn-actions button').allTextContents();
      const expected = ['Submit feedback', 'Copy feedback', 'Close'];
      if (labels.join('|') !== expected.join('|')) {
        problems.push(`${withSaver ? 'with' : 'without'} a save function the buttons are ${labels.join(', ') || 'missing'}`);
        continue;
      }
      const shown = await page.locator('[data-ink-root]').innerText();
      if (/flag|Copy note/i.test(shown)) problems.push('the panel still says flag or note');
      if (!shown.includes("Your feedback goes to the SenditGo team. Please don't include personal details.")) problems.push('no privacy line');
      await page.locator('#sgn-note').fill('smoke check note');
      if (!withSaver) {
        const submit = page.locator('[data-ink-root] [data-sgn="submit"]');
        await submit.click();
        await page.getByText('Feedback received. · 12345678-1234', { exact: true }).waitFor({ timeout: 5000 });
        await submit.click();
        await page.getByText('Thanks, feedback sent. · 12345678-1234', { exact: true }).waitFor({ timeout: 5000 });
        const requests = await page.evaluate(() => window.__feedbackPosts);
        assert.equal(requests.length, 2);
        assert.deepEqual(requests[0], requests[1]);
        assert.equal(requests[0].note, 'smoke check note');
        assert.match(requests[0].context, /^Page: /);
        assert.equal(await page.evaluate(() => window.__opened.length), 0);
        await page.evaluate(() => { window.__offlineFeedback = true; });
        await page.locator('#sgn-note').fill('offline smoke check note');
        await page.locator('[data-ink-root] [data-sgn="submit"]').click();
        await page.waitForFunction(() => /^Copied\. Paste it into the feedback form/.test(document.querySelector('[data-ink-root] .sgn-status')?.textContent || ''), null, { timeout: 5000 });
        const opened = await page.evaluate(() => window.__opened);
        const copied = await page.evaluate(() => navigator.clipboard.readText());
        const linkShown = await page.locator('[data-ink-root] [data-sgn="form"]').isVisible();
        if (opened.length !== 1 || !/^https:\/\/[a-z0-9-]+\.notion\.site\/[0-9a-f]{32}$/.test(opened[0][0])) problems.push(`the form opened ${opened.length} times (${opened.map((o) => o[0]).join(', ')})`);
        else if (!/noopener/.test(opened[0][2] || '')) problems.push('the form opens without noopener');
        if (!copied.includes('smoke check note') || !copied.startsWith('Page: ')) problems.push('Submit feedback did not copy the feedback with its context');
        if (!linkShown) problems.push('no link to the form after Submit feedback');
        // A refused text is neither copied nor sent.
        await page.locator('#sgn-note').fill('write to me at someone@example.com');
        await page.locator('[data-ink-root] [data-sgn="submit"]').click();
        await page.waitForFunction(() => /without email/.test(document.querySelector('[data-ink-root] .sgn-status')?.textContent || ''), null, { timeout: 5000 });
        if ((await page.evaluate(() => window.__opened.length)) !== 1) problems.push('a refused text still opened the form');
        await page.locator('[data-ink-root] [data-sgn="close"]').click();
        await checkFeedbackTab(page, 'after public feedback');
        continue;
      }
      await page.locator('[data-ink-root] [data-sgn="submit"]').click();
      await page.waitForFunction(() => document.querySelector('[data-ink-root] .sgn-status')?.textContent === 'Thanks, feedback sent. · smoke-receipt', null, { timeout: 5000 });
      const saved = await page.evaluate(() => window.__savedNotes);
      if ((await page.evaluate(() => window.__opened.length)) !== 0) problems.push('a page with a save function opened the public form');
      await page.locator('[data-ink-root] [data-sgn="copy"]').click();
      await page.waitForFunction(() => document.querySelector('[data-ink-root] .sgn-status')?.textContent === 'Copied.', null, { timeout: 5000 });
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      if (saved.length !== 1) problems.push(`the save function was called ${saved.length} times`);
      else {
        if (saved[0].note !== copied) problems.push('the saved text differs from the copied text');
        if (!/^[0-9a-f-]{36}$/.test(saved[0].nonce || '')) problems.push('no one-time id with the save');
        if (!copied.includes('smoke check note')) problems.push('the note text is missing');
      }
    } catch (error) {
      problems.push(String(error).split('\n')[0]);
    } finally {
      await context.close();
    }
  }
  if (problems.length) fail(key, problems.join('; '));
  else {
    passes.push(key);
    console.log(`ok   ${key}: public: submit, confirm, fall back to form when offline; with a save function it sends exactly the copied text and shows the receipt`);
  }
  return { key, ok: !problems.length, reached: problems.length ? 0 : 2, steps: 2, branches: ['without a save function', 'with a save function'] };
}

/**
 * Feedback inside a tour (20 Dec 2026): the step card's Feedback button opens the panel beside the card, with the
 * tour and step it is about, never over the card or the highlighted control, and the tour stays on the same step.
 * Copy feedback carries the tour lines; Close removes the panel and the keyboard returns to the card.
 */
async function tourFeedback(browser, theme) {
  const tour = tours.find((t) => t.id === 'dispatcher-day') || tours[0];
  const key = `tour feedback · ${theme}`;
  const problems = [];
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: theme });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.origin });
  await interceptFeedback(context);
  await context.addInitScript(() => { window.open = () => null; });
  const page = await context.newPage();
  try {
    const link = new URL(tourUrl(tour, false));
    if (theme === 'dark') link.searchParams.set('ink', 'false');
    await page.goto(link.href, { waitUntil: 'load' });
    const tip = page.locator(`${rootSelector} .sgt-tip--main[data-placed]`);
    await tip.waitFor({ timeout: 30000 });
    const before = await page.evaluate(() => JSON.stringify(window.SenditGoTour.current()));
    const button = tip.locator('[data-sgt="feedback"]');
    if ((await button.innerText()).trim() !== 'Feedback') problems.push('no Feedback button in the step card');
    await button.click();
    const panel = page.locator('[data-ink-root] .sgn-panel');
    await panel.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(500);
    const about = await page.locator('[data-ink-root] [data-sgn="about"]').innerText();
    if (about !== `About: ${tour.title} · step 1 of ${tour.steps.length} · /?tour=${tour.id}`) problems.push(`the context line reads "${about}"`);
    const overlap = await page.evaluate(() => {
      const p = document.querySelector('[data-ink-root] .sgn-panel').getBoundingClientRect();
      const hit = (r) => r.width > 0 && r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top;
      return [...document.querySelectorAll('.sgt-root .sgt-ring[data-placed], .sgt-root .sgt-tip[data-placed]')].filter((n) => hit(n.getBoundingClientRect())).length;
    });
    if (overlap) problems.push(`the panel covers ${overlap} of the tour's cards or rings`);
    await checkFeedbackTab(page, 'docked panel');
    await page.locator('#sgn-note').fill('tour smoke feedback');
    await page.locator('[data-ink-root] [data-sgn="copy"]').click();
    await page.waitForFunction(() => document.querySelector('[data-ink-root] .sgn-status')?.textContent === 'Copied.', null, { timeout: 5000 });
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    if (!copied.includes(`Tour: ${tour.id} · `) || !copied.includes(`Step: 1 of ${tour.steps.length}`)) problems.push('the copied text has no tour or step line');
    if (/@|user ?id|email/i.test(copied.replace('tour smoke feedback', ''))) problems.push('the copied context carries personal fields');
    // The panel grows (a refusal line, then a long text and its status) and must stay clear of the card and the
    // ring on every frame, over several of its 400 ms placement ticks. calibration (20 Dec 2026): measuring the
    // docked spot with the cap of the previous spot (a632e9d) overlapped the card on 66 of 163 frames.
    await page.evaluate(() => {
      window.__overlaps = 0;
      window.__frames = 0;
      const tick = () => {
        const panel = document.querySelector('[data-ink-root] .sgn-panel');
        if (!panel || panel.hidden) return;
        const p = panel.getBoundingClientRect();
        const hit = [...document.querySelectorAll('.sgt-root .sgt-ring[data-placed], .sgt-root .sgt-tip[data-placed], .sgt-root .sgt-card')]
          .some((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top; });
        window.__frames += 1;
        if (hit) window.__overlaps += 1;
        requestAnimationFrame(tick);
      };
      tick();
    });
    // Refusals, then a text one character over the limit, then one exactly at it (1,900 characters in all).
    await page.locator('#sgn-note').fill('test note');
    for (const k of ['ArrowRight', 'ArrowDown', 'Enter', 'Escape']) await page.locator('#sgn-note').press(k);
    for (const bad of ['demo@example.test', 'https://example.test', 'www.example.test', 'password=example', 'Bearer placeholder', 'a'.repeat(1900)]) {
      await page.locator('#sgn-note').fill(bad);
      await page.locator('[data-ink-root] [data-sgn="copy"]').click();
      await page.locator('[data-ink-root] [data-sgn="submit"]').click();
    }
    await page.locator('#sgn-note').fill('LIMIT_PROBE');
    await page.locator('[data-ink-root] [data-sgn="copy"]').click();
    await page.waitForFunction(() => document.querySelector('[data-ink-root] .sgn-status')?.textContent === 'Copied.', null, { timeout: 5000 });
    const probe = await page.evaluate(() => navigator.clipboard.readText());
    const room = 1900 - probe.length + 'LIMIT_PROBE'.length;
    await page.locator('#sgn-note').fill('a'.repeat(room + 1));
    await page.locator('[data-ink-root] [data-sgn="submit"]').click();
    await page.locator('[data-ink-root] [data-sgn="copy"]').click();
    await page.locator('#sgn-note').fill('a'.repeat(room));
    await page.locator('[data-ink-root] [data-sgn="submit"]').click();
    await page.waitForTimeout(1700);
    const geometry = await page.evaluate(() => {
      const r = document.querySelector('[data-ink-root] .sgn-panel').getBoundingClientRect();
      return { frames: window.__frames, overlaps: window.__overlaps, panel: [r.x, r.y, r.width, Math.round(r.height)].join(',') };
    });
    console.log(`     ${key}: ${geometry.overlaps} of ${geometry.frames} frames overlapped; panel at ${geometry.panel}`);
    if (geometry.frames < 30) problems.push(`only ${geometry.frames} frames sampled`);
    if (geometry.overlaps) problems.push(`the panel covered the card or the ring on ${geometry.overlaps} of ${geometry.frames} frames`);
    await page.locator('#sgn-note').fill('tour smoke feedback');
    await page.locator('[data-ink-root] [data-sgn="copy"]').click();
    await page.waitForFunction(() => document.querySelector('[data-ink-root] .sgn-status')?.textContent === 'Copied.', null, { timeout: 5000 });
    if ((await page.evaluate(() => JSON.stringify(window.SenditGoTour.current()))) !== before) problems.push('the tour moved while the panel was open');
    await page.locator('[data-ink-root] [data-sgn="close"]').click();
    if (await panel.isVisible()) problems.push('the panel stayed after Close');
    await checkFeedbackTab(page, 'after closing card feedback');
    if ((await page.evaluate(() => JSON.stringify(window.SenditGoTour.current()))) !== before) problems.push('the tour moved after Close');
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-sgt'));
    if (focused !== 'feedback') problems.push(`after Close the keyboard is on ${focused || 'nothing'}, not the card`);
    if (shots) await page.screenshot({ path: join(shots, `tour-feedback-${theme}-${width}.png`) }).catch(() => {});
  } catch (error) {
    problems.push(String(error).split('\n')[0]);
  } finally {
    await context.close();
  }
  if (problems.length) fail(key, problems.join('; '));
  else {
    passes.push(key);
    console.log(`ok   ${key}: Feedback opens beside the card with its context, the tour stays on its step, Close returns to the card`);
  }
  return { key, ok: !problems.length, reached: problems.length ? 0 : 1, steps: 1, branches: ['open, copy, close'] };
}

/**
 * Guides and tours (20 Dec 2026): the first-visit card shows once on a plain page and never on a tour link; the account
 * card offers Guides and tours, whose list has the ten tours with this browser's status; done is recorded only by the
 * Finish card; Reset all guides asks once and clears; Continue opens the tour at its step.
 */
async function guidesCheck(browser, theme) {
  const key = `guides · ${theme}`;
  const problems = [];
  const fresh = () => browser.newContext({ viewport: { width, height }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: theme });
  const shown = (page) => page.locator('[data-sgt-guides="welcome"]').isVisible().catch(() => false);
  try {
    // A tour link: straight into the tour, no welcome card.
    let context = await fresh();
    let page = await context.newPage();
    await page.goto(tourUrl(tours.find((t) => t.id === 'roster'), false), { waitUntil: 'load' });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed]`).waitFor({ timeout: 30000 });
    await page.waitForTimeout(800);
    if (await shown(page)) problems.push('the welcome card showed on a tour link');
    await context.close();

    // A first plain visit to a working page: no card (it could sit on the page's own action, as on Route Planning).
    context = await fresh();
    page = await context.newPage();
    await page.goto(new URL('run-management/route-planning/', base).href, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rp-edit-region"]', { timeout: 30000 });
    await page.waitForTimeout(1000);
    if (await shown(page)) problems.push('the welcome card showed on Route Planning');
    await context.close();

    // In-app navigation (no reload), Back and Forward: the card follows Home and never counts as an answer.
    context = await fresh();
    page = await context.newPage();
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(new URL('', base).href, { waitUntil: 'load' });
    await page.locator('[data-sgt-guides="welcome"]').waitFor({ timeout: 15000 });
    await page.locator('[data-testid="nav-run-management"]').first().click();
    if (!page.url().includes('route-planning')) await page.locator('[data-testid="nav-child-route-planning"]').click();
    await page.waitForSelector('[data-testid="rp-edit-region"]', { timeout: 30000 });
    await page.waitForTimeout(800);
    if (await shown(page)) problems.push('the welcome card stayed after moving to Route Planning in the app');
    await page.locator('[data-testid="rp-edit-region"]').click({ timeout: 5000 }).catch(() => problems.push('Edit region could not be clicked after moving there in the app'));
    await page.locator('[data-testid="nav-action"]').click();
    await page.locator('[data-sgt-guides="welcome"]').waitFor({ timeout: 10000 }).catch(() => problems.push('the welcome card did not come back on Home'));
    await page.locator('[data-testid="nav-run-management"]').first().click();
    if (!page.url().includes('route-planning')) await page.locator('[data-testid="nav-child-route-planning"]').click();
    await page.waitForSelector('[data-testid="rp-edit-region"]', { timeout: 30000 });
    await page.goBack();
    await page.waitForTimeout(1200);
    if (!(await shown(page))) problems.push('Back to Home did not bring the welcome card back');
    await page.goForward();
    await page.waitForTimeout(1200);
    if (await shown(page)) problems.push('Forward to Route Planning kept the welcome card');
    if (await page.evaluate(() => localStorage.getItem('sgt:v1:welcome'))) problems.push('navigating counted as an answer');
    await context.close();

    // A plain visit that starts on a working page gets the card when it reaches Home in the app.
    context = await fresh();
    page = await context.newPage();
    await page.goto(new URL('roster/', base).href, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
    await page.waitForTimeout(800);
    if (await shown(page)) problems.push('the welcome card showed on Roster');
    await page.locator('[data-testid="nav-action"]').click();
    await page.locator('[data-sgt-guides="welcome"]').waitFor({ timeout: 10000 }).catch(() => problems.push('reaching Home in the app did not show the welcome card'));
    await context.close();

    // A first plain visit to Home: the card once; Skip for now remembers it.
    context = await fresh();
    page = await context.newPage();
    await page.goto(new URL('', base).href, { waitUntil: 'load' });
    await page.locator('[data-sgt-guides="welcome"]').waitFor({ timeout: 15000 });
    const words = await page.locator('[data-sgt-guides="welcome"]').innerText();
    if (!/Take the tour/.test(words) || !/Skip for now/.test(words)) problems.push(`welcome card reads "${words.replace(/\s+/g, ' ')}"`);
    await page.locator('[data-sgg="skip"]').click();
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
    await page.waitForTimeout(1200);
    if (await shown(page)) problems.push('the welcome card came back after Skip for now');

    // The account card: Guides and tours, ten tours, nothing done yet.
    await page.locator('[data-testid="account-button"]').click();
    await page.locator('[data-sgt-guides="open"]').click();
    await page.locator('.sgg-dialog').waitFor({ timeout: 10000 });
    const rows = await page.locator('.sgg-row').count();
    const count = await page.locator('[data-sgg="count"]').innerText();
    if (rows !== 10 || count !== '0 of 10 done') problems.push(`the list has ${rows} rows and says "${count}"`);
    await page.locator('[data-sgg="close"]').click();

    // A tour taken to its Finish card is Done; one left part way is In progress from its step.
    await page.goto(tourUrl(tours.find((t) => t.id === 'insight'), false), { waitUntil: 'load' });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed]`).waitFor({ timeout: 30000 });
    for (let i = 0; i < 40 && !(await page.evaluate(() => window.SenditGoTour.current()?.ended)); i += 1) {
      await page.evaluate(() => window.SenditGoTour.next());
      await page.waitForTimeout(120);
    }
    const ended = await page.evaluate(() => window.SenditGoTour.current()?.ended);
    if (!ended) problems.push('the Insight tour did not reach its Finish card');
    await page.locator(`${rootSelector} .sgt-card [data-sgt="close"]`).click();
    await page.goto(tourUrl(tours.find((t) => t.id === 'roster'), false), { waitUntil: 'load' });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed]`).waitFor({ timeout: 30000 });
    await page.evaluate(() => { window.SenditGoTour.next(); window.SenditGoTour.next(); });
    await page.waitForTimeout(400);
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed] [data-sgt="leave"]`).click();
    await page.locator('[data-testid="account-button"]').click();
    await page.locator('[data-sgt-guides="open"]').click();
    await page.locator('.sgg-dialog').waitFor({ timeout: 10000 });
    const status = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.sgg-row')].map((r) => [r.dataset.tour, r.dataset.status])));
    const after = await page.locator('[data-sgg="count"]').innerText();
    if (status.insight !== 'done' || status.roster !== 'in-progress' || after !== '1 of 10 done') problems.push(`statuses ${JSON.stringify(status)} · "${after}"`);
    const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sgt:')).sort().join(','));
    if (stored !== 'sgt:v1:insight,sgt:v1:roster,sgt:v1:welcome') problems.push(`stored keys ${stored}`);
    const roster = await page.evaluate(() => JSON.parse(localStorage.getItem('sgt:v1:roster')));
    if (Object.keys(roster).sort().join(',') !== 'at,done,sig,step' || roster.done !== false || roster.step !== 3) problems.push(`roster entry ${JSON.stringify(roster)}`);

    // Reset all guides asks once, then clears; the welcome answer stays.
    await page.locator('[data-sgg="reset"]').click();
    if (!(await page.locator('[data-sgg="confirm"]').isVisible())) problems.push('Reset all guides did not ask first');
    await page.locator('[data-sgg="reset-yes"]').click();
    const cleared = await page.locator('[data-sgg="count"]').innerText();
    const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sgt:')).join(','));
    if (cleared !== '0 of 10 done' || left !== 'sgt:v1:welcome') problems.push(`after reset: "${cleared}", keys ${left}`);

    // Continue opens the tour at its step.
    await page.locator('[data-sgg="close"]').click();
    await page.goto(tourUrl(tours.find((t) => t.id === 'roster'), false), { waitUntil: 'load' });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed]`).waitFor({ timeout: 30000 });
    await page.evaluate(() => { window.SenditGoTour.next(); window.SenditGoTour.next(); window.SenditGoTour.stop(); });
    await page.locator('[data-testid="account-button"]').click();
    await page.locator('[data-sgt-guides="open"]').click();
    await page.locator('.sgg-row[data-tour="roster"] [data-sgg="resume"]').click();
    await page.waitForFunction(() => window.SenditGoTour.current()?.tourId === 'roster', null, { timeout: 30000 });
    const at = await page.evaluate(() => window.SenditGoTour.current().step);
    if (at !== 3) problems.push(`Continue opened step ${at}, not 3`);
    if (shots) await page.screenshot({ path: join(shots, `guides-${theme}-${width}.png`) }).catch(() => {});
    await context.close();

    // An empty tour= is still a tour link; a tour started from a slide answers the welcome for later plain visits.
    context = await fresh();
    page = await context.newPage();
    await page.goto(`${new URL('', base).href}?tour=`, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
    await page.waitForTimeout(1000);
    if (await shown(page)) problems.push('the welcome card showed with an empty tour=');
    await page.goto(`${new URL('roster/', base).href}?tour=roster&step=3`, { waitUntil: 'load' });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed]`).waitFor({ timeout: 30000 });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed] [data-sgt="leave"]`).click();
    await page.goto(new URL('', base).href, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
    await page.waitForTimeout(1000);
    if (await shown(page)) problems.push('the welcome card came back after a tour started from a slide');

    // During a tour the list is on top, keeps the keyboard, and only its own button passes the tour's guard.
    await page.goto(tourUrl(tours.find((t) => t.id === 'dispatcher-day'), false), { waitUntil: 'load' });
    await page.locator(`${rootSelector} .sgt-tip--main[data-placed]`).waitFor({ timeout: 30000 });
    await page.evaluate(() => {
      window.__lookalike = 0;
      const b = document.createElement('button');
      b.textContent = 'lookalike';
      b.setAttribute('data-sgt-guides', 'open');
      b.id = 'sgt-lookalike';
      b.style = 'position:fixed;left:60%;top:120px;z-index:100000';
      b.addEventListener('click', () => { window.__lookalike += 1; });
      document.body.append(b);
    });
    await page.locator('#sgt-lookalike').click().catch(() => {});
    if (await page.evaluate(() => window.__lookalike)) problems.push('an app button marked like the guides passed the tour guard');
    await page.evaluate(() => document.getElementById('sgt-lookalike').remove());
    await page.locator('[data-testid="account-button"]').click();
    await page.locator('[data-testid="account-card"] [data-sgt-guides="open"]').click();
    await page.locator('.sgg-dialog').waitFor({ timeout: 10000 });
    const covered = await page.evaluate(() => [...document.querySelectorAll('.sgg-dialog button')].filter((x) => {
      const r = x.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return false;
      return !x.contains(document.elementFromPoint(r.x + r.width / 2, Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2))));
    }).length);
    if (covered) problems.push(`${covered} list buttons are covered during a tour`);
    const focusTrail = [];
    for (const k of ['Tab', 'Tab', 'Shift+Tab']) {
      await page.keyboard.press(k);
      focusTrail.push(await page.evaluate(() => [document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent, Boolean(document.activeElement?.closest('.sgg-dialog'))]));
    }
    if (!focusTrail.every((f) => f[1]) || focusTrail[0][0] === focusTrail[1][0]) problems.push(`keyboard in the list: ${JSON.stringify(focusTrail)}`);
    await page.keyboard.press('Escape');
    await context.close();

    // Storage that refuses writes: no welcome nagging, and the list says progress is not saved.
    context = await fresh();
    await context.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    page = await context.newPage();
    await page.goto(new URL('', base).href, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
    await page.waitForTimeout(1000);
    if (await shown(page)) problems.push('the welcome card showed where the browser cannot keep the answer');
    await page.locator('[data-testid="account-button"]').click();
    await page.locator('[data-sgt-guides="open"]').click();
    const savedLine = await page.locator('[data-sgg="saved"]').innerText();
    if (!/^Not saved/.test(savedLine)) problems.push(`with storage refused the list says "${savedLine}"`);
    await context.close();

    // Take the tour starts A dispatcher's day.
    context = await fresh();
    page = await context.newPage();
    await page.goto(new URL('', base).href, { waitUntil: 'load' });
    await page.locator('[data-sgg="take"]').click();
    await page.waitForFunction(() => window.SenditGoTour.current()?.tourId === 'dispatcher-day', null, { timeout: 30000 });
    await context.close();
  } catch (error) {
    problems.push(String(error).split('\n')[0]);
  }
  if (problems.length) fail(key, problems.join('; '));
  else {
    passes.push(key);
    console.log(`ok   ${key}: welcome once and never on a tour link; ten tours with Done only after Finish; reset asks; Continue opens the step`);
  }
  return { key, ok: !problems.length, reached: problems.length ? 0 : 1, steps: 1, branches: ['welcome, list, done, reset, continue, take'] };
}

/**
 * The Replan Orders paths a visitor takes when they press Next instead of a Cmd or Ctrl-click (design v4): Select
 * remaining Orders ticks Liam's run instead, and with one target Split by nearest says so and continues to Review.
 * Walked once, in English with a light system, after the main walks.
 * calibration (16 Dec 2026): pointing the Split by nearest fallback back at `retarget` turned this red (1 of 2
 * branches); restored byte-identical (cmp).
 */
/**
 * The tours are English only because the demo app is: this binds the two, so a release never pairs English tours with
 * an app that still offers Traditional Chinese. An old lang=zh-TW link and Profile must both show English.
 * calibration (18 Dec 2026): run against the bilingual app (published 8f2497e8) it fails; against the English build it
 * passes.
 */
async function publicLanguage(browser) {
  const key = 'public language';
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: 'light' });
  const page = await context.newPage();
  const problems = [];
  try {
    for (const path of ['?lang=zh-TW', 'roster/?lang=zh-TW', 'profile/?lang=zh-TW']) {
      await page.goto(new URL(path, base).href, { waitUntil: 'load' });
      await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
      await page.waitForTimeout(1200);
      const seen = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        address: new URL(location.href).searchParams.get('lang'),
        choice: document.querySelectorAll('[data-testid="pref-language"]').length,
        chinese: [...document.querySelectorAll('[data-testid="rail"] *, h1, h2')].some((el) => /[\u3400-\u9fff]/.test(el.textContent || '')),
      }));
      if (!/^en\b/.test(seen.lang)) problems.push(`${path} marks the page "${seen.lang}"`);
      if (seen.address) problems.push(`${path} keeps lang in the address`);
      if (seen.choice) problems.push(`${path} offers a language choice`);
      if (seen.chinese) problems.push(`${path} shows Chinese in the side rail or headings`);
    }
    // Navigation from an old link: the address loses lang but keeps its other parts, and neither a tab nor a reload
    // brings lang back (the app must drop it before its router starts).
    await page.goto(new URL('run-management/order-status/?lang=zh-TW&x=1#keep', base).href, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="tab-run-sheets"]', { timeout: 30000 });
    const start = new URL(page.url());
    if (start.searchParams.has('lang')) problems.push('order status keeps lang in the address');
    if (start.searchParams.get('x') !== '1' || start.hash !== '#keep') problems.push(`order status lost its other parts (${start.search}${start.hash})`);
    const href = await page.getAttribute('[data-testid="tab-run-sheets"]', 'href');
    if (/[?&]lang=/.test(href || '')) problems.push(`the Run Sheets tab links to ${href}`);
    await page.click('[data-testid="tab-run-sheets"]');
    await page.waitForURL(/run-sheets/, { timeout: 15000 });
    if (new URL(page.url()).searchParams.has('lang')) problems.push('following a tab brings lang back');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="rail"]', { timeout: 30000 });
    if (new URL(page.url()).searchParams.has('lang') || !/^en\b/.test(await page.evaluate(() => document.documentElement.lang)))
      problems.push('after a reload the page is not English without lang');
  } catch (error) {
    problems.push(String(error).split('\n')[0]);
  } finally {
    await context.close();
  }
  if (problems.length) fail(key, `the demo is not English only: ${problems.join('; ')}`);
  else {
    passes.push(key);
    console.log(`ok   ${key}: English on old lang=zh-TW links and in Profile, no language choice`);
  }
  return { key, ok: !problems.length, reached: problems.length ? 0 : 3, steps: 3, branches: ['home', 'roster', 'profile'] };
}

async function replanBranches(browser) {
  const tour = tours.find((t) => t.id === 'replan-orders');
  const key = 'replan-orders branches';
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: 'light' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const root = page.locator(`${rootSelector}[data-tour="${tour.id}"]`);
  const at = (n) => page.waitForFunction(([sel, n]) => document.querySelector(sel)?.getAttribute('data-step') === String(n) &&
    ['step', 'unavailable'].includes(document.querySelector(sel)?.getAttribute('data-state')), [`${rootSelector}[data-tour="${tour.id}"]`, n], { timeout: 15000 });
  const number = (id) => tour.steps.findIndex((s) => s.id === id) + 1;
  const next = () => root.locator('.sgt-tip--main [data-sgt="next"]').click();
  const done = [];
  try {
    await page.goto(tourUrl(tour, false), { waitUntil: 'domcontentloaded' });
    await at(number('select-route'));
    await next(); // no Cmd or Ctrl-click
    await at(number('select-route') + 1);
    await page.locator('[data-testid="map-driver"][data-driver-uid="drv-03"]').click();
    await at(number('select-remaining'));
    await page.locator('[data-testid="om-replan-run-card"] [data-testid="om-select-remaining"]').click();
    await at(number('untick-order'));
    done.push('Next instead of Cmd or Ctrl-click: Select remaining Orders');
    await page.locator('[data-testid="om-replan-run-card"] [data-testid="om-pick-S0170023"]').click();
    await page.getByTestId('om-bar-reassign').click();
    await page.locator('[data-testid="map-stop"][data-stop-id="48214-s3"]').click();
    await at(number('add-target'));
    await next(); // no second target
    await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute('data-state') === 'unavailable', `${rootSelector}[data-tour="${tour.id}"]`, { timeout: 15000 });
    await root.locator('.sgt-card [data-sgt="continue"]').click();
    await at(number('review'));
    done.push('one target: nothing to split, on to Review');
    console.log(`ok   ${key}: ${done.join('; ')}`);
    passes.push(key);
  } catch (error) {
    fail(key, `${done.length} of 2 branches, then ${String(error).split('\n')[0]}`);
    if (shots) await page.screenshot({ path: join(shots, 'replan-orders-branches-FAIL.png') }).catch(() => {});
  } finally {
    await context.close();
  }
  return { key, ok: done.length === 2, reached: done.length, steps: 2, branches: done };
}

const browser = await browsers[engine].launch(launchOptions);
console.log(`Browser: ${engine} ${browser.version()} · ${base.href} · ${width}x${height}`);
if (shots) await mkdir(shots, { recursive: true });
const results = [];
try {
  for (const tour of tours.filter((t) => !only || only.includes(t.id) || (t.aliases || []).some((a) => only.includes(a))))
    for (const lang of langs) for (const theme of themes) results.push(await walk(browser, tour, lang, theme));
  if (width >= 1024 && (!only || ['replan-orders', 'change-driver', 'express-dispatch'].some((id) => only.includes(id))))
    results.push(await replanBranches(browser));
  results.push(await persistentFeedback(browser));
  results.push(await deliveryOutcomes(browser));
  results.push(await optionalToolSave(browser));
  for (const theme of themes) results.push(await tourFeedback(browser, theme));
  for (const theme of themes) results.push(await guidesCheck(browser, theme));
  if (!only || ['order-status', 'roster'].some((id) => only.includes(id))) results.push(await optionalToolKeepsClear(browser));
  if (!PUBLIC_LOCALES.includes('zh-TW')) results.push(await publicLanguage(browser));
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
