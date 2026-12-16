import {fileURLToPath} from 'node:url';
import {checkExpressMove,checkScannedMove,checkMovingRuns,checkOnRouteSplit} from './express-check.mjs';
import {checkCoverage} from './coverage-check.mjs';
import {checkEdits} from './edit-check.mjs';
import {checkActive} from './active-check.mjs';
import { readOnlyRunSheets } from '../src/tours/run-sheets.js';
import { practice } from './practice.mjs';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';
import { toSelector } from '../src/anchors.js';
import { tours } from '../src/tours/index.js';

const base = new URL(process.argv[2]);
assert(base.pathname.endsWith('/'), 'The Pages base URL must end with a slash.');
const rootSelector = '[data-senditgo-tour-root]';
const options = { viewport: { width: 1440, height: 790 }, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: 'light' };
// Keep the Pages release gate on installed Chrome. Allow the same checks to
// run locally against Playwright's pinned Chromium, Firefox and WebKit.
const browsers = { chrome: chromium, chromium, firefox, webkit };
const engine = process.env.TOUR_BROWSER || 'chrome';
assert(Object.hasOwn(browsers, engine), 'Choose chrome, chromium, firefox or webkit.');
const launchOptions = engine === 'chrome'
  ? (process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
  : {};
const browser = await browsers[engine].launch(launchOptions);
console.log(`Browser: ${engine} ${browser.version()}`);

function tourUrl(tour) {
  const route = tour.steps[0].route.replace(/^\//, '');
  const link = new URL(route ? route + '/' : '', base);
  link.searchParams.set('tour', tour.id);
  return link.href;
}

async function operationalData(page) {
  return page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) =>
    /^(?:sg-public-au-v1|sg-v3-proto):(operations|regions|shifts|leaves|trays|unconfirmed):/.test(key))));
}

async function openTour(page, tour, first = 1, zh = false) {
  const link = new URL(tourUrl(tour));
  if (zh) link.searchParams.set('lang', 'zh-TW');
  if (first > 1) link.searchParams.set('step', String(first));
  const response = await page.goto(link.href, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200, tour.id + ' entry');
  return page.locator(`${rootSelector}[data-tour="${tour.id}"]`);
}

// Capture the narration and all rings on the SAME animation frame. A step
// counter alone does not prove the guide is pointing to what it describes.
async function verifyCues(active, step, zh, key) {
  const cues = step.prompts.map(p => ({
    selector: toSelector(p.target), copy: (zh ? p.textZh : p.text).replaceAll('**','')
  }));
  const result = await active.evaluate(async (root, cues) => {
    function check() {
      const tips = [...root.querySelectorAll('.sgt-tip')];
      const rings = [...root.querySelectorAll('.sgt-ring')];
      if (tips.length !== cues.length || rings.length !== tips.length) return 'wrong cue count';
      const visibleTips = tips.filter(el => getComputedStyle(el).visibility === 'visible');
      const frames = rings.filter(el => el.hasAttribute('data-placed'));
      if (root.querySelectorAll('.sgt-ring--pulse[data-placed],.sgt-tip[data-placed] [data-sgt="next"]').length !== 1) return 'expected exactly one action cue';
      const cue = root.querySelector('.sgt-ring--pulse[data-placed],.sgt-tip[data-placed] [data-sgt="next"]');
      const style = getComputedStyle(cue,'::after');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches &&
          (style.animationName !== 'sgt-pulse' || style.animationIterationCount !== 'infinite')) return 'missing repeating cue';
      const collides = (a,b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      for (const [i, tip] of visibleTips.entries()) {
        const box = tip.getBoundingClientRect();
        if (box.left < -1 || box.right > innerWidth+1 || box.top < -1 || box.bottom > innerHeight+1) return 'clipped instruction';
        for (const other of visibleTips.slice(i+1)) if (collides(box, other.getBoundingClientRect())) return 'overlapping tour prompts';
        for (const [j, frame] of frames.entries()) {
          if (i !== j && collides(box, frame.getBoundingClientRect())) return 'prompt covers another highlight';
          if (j > i && collides(frames[i].getBoundingClientRect(), frame.getBoundingClientRect())) return 'overlapping frames';
        }
      }
      const speech = [tips[0].getAttribute('aria-label')+'.'];
      for (const [i, {selector,copy}] of cues.entries()) {
        const ring = rings[i], tip = tips[i];
        const visible = getComputedStyle(tip).visibility === 'visible';
        if (visible !== (getComputedStyle(ring).visibility === 'visible')) return 'orphaned ring '+selector;
        if (!visible && i === 0) return 'missing main cue';
        if (!visible) continue;
        const words = tip.querySelector('.sgt-tip__text').textContent;
        if (words !== copy) return 'wrong language or cue '+selector;
        speech.push(words);
        const r = ring.getBoundingClientRect();
        const aligned = [...document.querySelectorAll(selector)].some(el => {
          const b = el.getBoundingClientRect();
          // The ring may be clipped to the viewport or a scrolling panel.
          return b.width>0 && b.height>0 && r.width>8 && r.height>8 &&
            getComputedStyle(el).visibility !== 'hidden' &&
            r.left+5>=b.left && r.top+5>=b.top && r.right-5<=b.right && r.bottom-5<=b.bottom;
        });
        if (!aligned) return 'misplaced ring '+selector;
      }
      const hint=tips[0].querySelector('.sgt-tip__hint');
      if (hint) speech.push(hint.textContent);
      if (root.querySelector('.sgt-live').textContent !== speech.join(' ')) return 'stale spoken cue';
      return '';
    }
    let issue;
    for (let i=0; i<30; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      issue=check();
      if (!issue) break;
    }
    return issue;
  }, cues);
  assert.equal(result, '', key+' '+result);
}

// The modal can take focus during its opening transition, before the guide restores it.
async function waitForSplitGuide(page) {
  const dialog = page.getByTestId('ed-driver-dialog').getByRole('dialog');
  await dialog.waitFor({ state: 'visible' });
  await dialog.evaluate(async node => {
    await Promise.allSettled(node.getAnimations().map(animation => animation.finished));
  });
  const first = page.locator(`${rootSelector}[data-tour="express-dispatch"][data-step="1"][data-state="step"]`);
  await first.locator('.sgt-tip--main [data-sgt="next"]:focus').waitFor({ timeout: 3000 });
}

async function walk(tour, zh = false) {
  const language = zh ? 'zh-TW' : 'en';
  console.log('Checking', tour.id, language);
  let selected;
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const writes = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin === base.origin && !['GET', 'HEAD', 'OPTIONS'].includes(request.method())) writes.push(request.method() + ' ' + url.pathname);
    });
    const root = await openTour(page, tour, 1, zh);
    await root.locator('.sgt-tip--main:visible').waitFor();
    const before = await operationalData(page);
    let coverage, afterAuto;
    let inspected;
    let factsSeen = false;
    for (const [index, step] of tour.steps.entries()) {
      const number = index + 1;
      if (tour.restartFresh) console.log('Practice',tour.id,language,number);
      const active = page.locator(`${rootSelector}[data-tour="${tour.id}"][data-step="${number}"][data-state="step"]`);
      if (tour.id === 'dispatcher-day' && number === 6) {
        await page.locator(rootSelector+'[data-tour="dispatcher-day"]:is([data-step="6"],[data-step="7"])[data-state="step"]').waitFor();
        if (!(await active.count())) {
          assert(await page.getByTestId('om-left-rail').isVisible());
          continue;
        }
      }
      await active.waitFor();
      if (tour.id === 'dispatcher-day' && number === 3) {
        await page.getByTestId('pending-section-toggle').waitFor();
        await page.locator('[data-testid^="pending-select-"]').first().waitFor();
      }
      const prompt = step.prompts[0];
      const main = active.getByRole('dialog');
      const target = page.locator(toSelector(prompt.target)).filter({ visible: true }).first();
      assert.equal(await main.getAttribute('aria-label'), zh ? `導覽步驟 ${number}／${tour.steps.length}` : `Tour step ${number} of ${tour.steps.length}`);
      assert.equal(await main.locator('.sgt-tip__text').innerText(), (zh ? prompt.textZh : prompt.text).replaceAll('**', ''), tour.id + ' visible copy at ' + number);
      const route = new URL(page.url()).pathname.slice(base.pathname.length).replace(/\/$/, '');
      assert.equal('/' + route, step.route);
      await target.waitFor();
      await verifyCues(active, step, zh, tour.id+' '+language+' '+number);

      if (toSelector(prompt.target).includes('pending-select-')) {
        const id = (await target.getAttribute('data-testid')).slice('pending-select-'.length);
        const checkbox = page.getByTestId('pending-check-' + id).getByRole('checkbox');
        inspected = { id, checked: await checkbox.isChecked() };
      }
      if (toSelector(prompt.target).includes('om-order-summary-')) {
        assert(inspected, 'Inspect an order before showing its facts');
        assert.equal(await target.getAttribute('data-testid'), 'om-order-summary-' + inspected.id);
        assert.equal(await page.getByTestId('pending-check-' + inspected.id).getByRole('checkbox').isChecked(), inspected.checked);
        assert.equal(await page.getByTestId('pending-select-' + inspected.id).getAttribute('aria-expanded'), 'true');
        assert.equal(await target.getByRole('columnheader', { name: 'SKU' }).count(), 1);
        assert.equal(await target.getByRole('columnheader', { name: 'Remaining qty' }).count(), 1);
        factsSeen = true;
      }

      // Assert the application state independently of what the tour claims.
      const id = key => page.getByTestId(key);
      if (step.practiceTask) {
        const href = new URL(await main.locator('.sgt-related').getAttribute('href'),page.url());
        assert(href.pathname.endsWith('/run-management/order-management/'));
        assert.equal(href.searchParams.get('view'),step.practiceTask==='transfer'?'list':'map');
        if(step.practiceTask==='transfer') assert.equal(href.searchParams.get('sheet'),'48214');
      }
      if (step.relatedTour) {
        const url = new URL(await main.locator('.sgt-related').getAttribute('href'), page.url());
        assert.equal(url.searchParams.get('tour'), step.relatedTour);
        if (zh) assert.equal(url.searchParams.get('lang'),'zh-TW');
      }
      if ((tour.id === 'express-dispatch' && number === 3) || (tour.id === 'roster-auto-assign' && number === 4)) {
        for (const useChinese of [!zh, zh]) {
          await main.locator('[data-sgt="language"]').click();
          await page.locator(rootSelector+'[lang="'+(useChinese?'zh-TW':'en')+'"][data-step="'+number+'"][data-state="step"]').waitFor();
          await verifyCues(active,step,useChinese,tour.id+' switch in place');
        }
      }
      if (tour.id === 'roster-auto-assign') {
        if (number === 2) coverage = await id('alloc-count').innerText();
        if (number === 4) {
          await id('alloc-foot').waitFor();
          afterAuto = Number.parseInt(await id('alloc-count').innerText(),10);
          assert(afterAuto > 0);
        }
        if (number === 6) {
          await id('alloc-replacing').waitFor();
          assert(await id('alloc-panel-apply').isDisabled());
        }
        if (number === 7) {
          assert.equal(Number.parseInt(await id('alloc-count').innerText(),10), afterAuto-1);
          assert.equal(await id('alloc-panel').count(),0);
        }
        if (number === 9) assert(await id('alloc-changes').locator('li').count() > 0);
        if (number === 12) {
          assert.equal(await id('alloc-count').innerText(), coverage);
          assert.equal(await id('alloc-foot').count(),0);
          assert.equal(await id('alloc-confirmed').count(),0);
        }
        if (number === 14) await id('roster-week-board').waitFor();
      }
      if (tour.id === 'express-dispatch') {
        if (number >= 3 && number <= 4) {
          const ticked = page.locator('[data-testid^="ed-order-check-"] input:checked');
          assert.equal(await ticked.count(), number===3 ? 0 : 1, 'selected count at step '+number);
          assert.equal(await id('ed-order-check-S0170024').locator('input').isChecked(),number!==3);
          for (const order of ['S0170025','S0170029']) {
            assert.equal(await id('ed-kept-'+order).count(),1);
            assert.equal(await id('ed-order-check-'+order).count(),0);
          }
        }
        if (number===4) {
          assert(await id('ed-handover-S0170025').isVisible());
          assert.equal(await id('ed-handover-S0170029').count(),0);
        }
        if (number===6) assert(await id('ed-move').isDisabled());
        if (number===7) {
          assert(await id('ed-move').isEnabled());
          assert.match(await id('ed-shift-drv-05').innerText(), /NSW PM/);
          assert.equal(await target.getAttribute('data-testid'),'ed-move');
          assert.match((await target.innerText()).replace(/\s/g,''),zh?/^確認改派$/:/^MoveOrder$/i);
          assert.equal(await page.locator('[data-testid^="ed-order-check-"] input:checked').count(),1);
          assert(await id('ed-order-check-S0170024').locator('input').isChecked());
          assert.equal(await id('ed-summary').count(),0);
        }
      }
      if (tour.id === 'dispatcher-day' && number === 7) {
        assert(await page.locator('[data-testid^="pending-order-add-"]:visible').count() > 0);
      }
      if (tour.id === 'roster' && [8,11,12].includes(number)) {
        const count = Number.parseInt(await id('roster-shifts-count').innerText(), 10);
        if (number === 8) {
          assert(count > 0);
          assert.equal(await id('roster-shifts-select-all').getAttribute('data-all'), 'true');
        } else if (number === 11) assert(count < selected, 'whole shift cleared');
        else {
          assert.equal(count, selected - 1, 'one individual day cleared');
          assert(await page.locator('[data-testid^="roster-shift-all-"] input[aria-checked="mixed"]').count() > 0);
        }
        selected = count;
      }
      if (tour.id === 'order-management' && number === 7 && zh) {
        assert(await root.getByRole('group', { name: '練習選取' }).isVisible());
      }
      if (tour.id === 'order-management' && number === 17) {
        assert.match(await target.innerText(), /\b5\s*→\s*2\b/, 'original stop IDs, moved 5 before 2');
      }
      if (tour.id === 'order-status') {
        if (number === 4) assert.equal(await id('os-pod').getAttribute('data-pod'), 'none');
        if (number === 6) assert.equal(await id('order-delivery-details').getAttribute('data-editing'), 'true');
        if (number === 10) assert(await id('re-add').isDisabled(), 'comments required');
        if (number === 15) {
          assert.equal(await target.getAttribute('data-pod'), 'on-file');
          assert.equal(await id('os-edit-order').count(), 0);
        }
        if (number === 19) assert.equal(await id('os-quick-report').count(), 0, 'no repeated report');
        if (number === 23) assert(await id('os-edit-order').isVisible(), 'unallocated order can be edited');
      }
      if (tour.id === 'run-sheets') {
        if (readOnlyRunSheets && route.startsWith('run-management/run-sheets')) {
          const hidden = ['rs-proof','rs-proof-toggle','os-pod','os-no-pod','rs-stop-actions','rs-stop-open-om','rs-reorder','rs-optimise','rs-footer','rs-retry-sync','rs-express-dispatch'];
          for (const name of hidden) assert.equal(await id(name).count(), 0, name + ' must not render');
          assert.equal(await page.locator('[data-testid^="rs-action-"], [data-testid^="rs-assign-"]').count(), 0);
          if (number === 4) assert(await id('rs-open-order-S0170024').isVisible());
        }
        if (prompt.target === 'rs-stops') assert.equal(await target.getAttribute('data-reorder'), 'true');
        if (prompt.target === 'rs-reorder-simulate') assert(await target.isDisabled(), 'simulate needs an actual move');
        if (number === tour.steps.length) assert.match(route, /order-status\/S0170044$/);
      }
      if (tour.id === 'route-planning') {
        if (number === 2) assert.equal(await id('rp-region-reg-west').getAttribute('aria-current'), 'true');
        if (number === 3) assert.equal(await target.getByRole('radio').count(), 6);
        if (number === 5) assert.equal(await id('rp-shift-editor').getAttribute('data-shift'), 'new');
        if (number === 6) assert.equal(await id('rp-day-5').getAttribute('aria-checked'), 'true');
        if (number === 7) assert.equal(await id('rp-day-5').getAttribute('aria-checked'), 'false');
        if (number === 10) assert.equal(await id('rp-shift-editor').count(), 0);
      }
      if (tour.id === 'insight' && prompt.target === 'insight-weekly-view') {
        assert.equal(await id('insight-card-distanceDriven').getAttribute('aria-pressed'),'true');
        await id('driver-distance-chart').waitFor();
        assert.equal(await id('insight-row-all').count(),0);
      }
      if (tour.id === 'insight' && prompt.target === 'insight-composition') {
        const parts = await target.locator('.sb-seg[data-part]').evaluateAll(nodes =>
          nodes.map(n => [n.dataset.part, Number(n.style.flexGrow), getComputedStyle(n).backgroundColor]));
        assert.deepEqual(parts.map(p => p[1]), [2,1,1,2,1]);
        assert.equal(new Set(parts.map(p => p[2])).size, 5, 'distinguishable exception colours');
        for (const [key,,colour] of parts) {
          const swatch = target.locator('.sb-legend [data-part="' + key + '"] .sb-sw');
          assert.equal(await swatch.evaluate(el => getComputedStyle(el).backgroundColor), colour, key);
        }
      }

      if (tour.id === 'run-sheets' && number === 4) {
        assert.equal(await active.locator('.sgt-tip:visible').count(), 1);
        assert.equal(await active.locator('.sgt-ring[data-placed]').count(), 1);
        assert.doesNotMatch(await page.locator('body').innerText(), /Return to Unallocated/i);
      }
      if (tour.id==='order-management' && number===11) {
        const row=page.locator('[data-testid^="stop-row-"]').filter({has:id('order-line-S0170025')});
        assert.equal(await row.getByTestId(prompt.target).count(),1);
        assert(await target.getByRole('button',{name:/^(Change Driver|改派司機|更換司機)$/i}).first().isVisible());
      }
      if (tour.id === 'order-management' && [11,12].includes(number)) {
        const url = page.url();
        const cue = number === 11 ? active.locator('[data-sgt="next"]') : active.locator('.sgt-ring--pulse');
        await cue.waitFor();
        if (zh) await page.emulateMedia({reducedMotion:'reduce'});
        const animation = await cue.evaluate(el => getComputedStyle(el,'::after').animationName);
        assert.equal(animation, zh ? 'none' : 'sgt-pulse');
        await page.getByTestId('tab-order-status').click({timeout:5000});
        assert.equal(page.url(), url, 'unrelated header link must not navigate');
        assert.equal(await root.getAttribute('data-step'), String(number));
        if (zh) await page.emulateMedia({reducedMotion:'no-preference'});
      }
      const action = step.advanceOn === 'click' ? target : main.locator('[data-sgt="next"]');
      // A ringed checkbox row hands the focus to its checkbox, which Space toggles (Enter does not).
      if (tour.id === 'express-dispatch' && number === 1) {
        await waitForSplitGuide(page);
        if (zh) {
          // Reproduce a delayed modal focus handoff after the ordinary 1.5 s grace period.
          await page.waitForTimeout(1650);
          await page.getByTestId('ed-driver-dialog').locator('div[tabindex="0"]').first().focus();
          await waitForSplitGuide(page);
        }
      }
      assert.equal(await action.evaluate((element) => element === document.activeElement || element.contains(document.activeElement)), true, tour.id + ' keyboard focus at step ' + number);
      const box = await page.evaluate(() => document.activeElement.matches('input[type="checkbox"], input[type="radio"]'));
      if (step.waitForChoice) {
        await page.keyboard.press('ArrowDown');
        const option = page.locator('.ant-select-dropdown:visible .ant-select-item-option:not(.ant-select-item-option-disabled)').filter({hasText:'NSW PM'}).first();
        await option.waitFor();
        assert.equal(await root.getAttribute('data-step'),String(number),'opening the menu must not advance');
        await option.click();
        continue;
      }
      await page.keyboard.press(box ? 'Space' : 'Enter');
    }
    await root.locator('.sgt-card--end').waitFor();
    assert.equal(await root.getByRole('heading').innerText(), zh ? tour.end.titleZh : tour.end.title);
    assert.deepEqual(await operationalData(page), before, tour.id + ' changed operational data');
    assert.deepEqual(writes, [], tour.id + ' sent a write request');
    if (tour.id === 'order-management') assert(factsSeen, 'OM must demonstrate inspection without selecting an order for dispatch');
    await root.getByRole('button', { name: zh ? '重新開始' : 'Start again' }).click();
    await root.locator('.sgt-tip--main:visible').waitFor();
    if (tour.id === 'express-dispatch') await waitForSplitGuide(page);
    await page.keyboard.press('Escape');
    await root.waitFor({ state: 'detached' });
    console.log('Aligned rings, visible copy and screen-reader text: '+tour.id+' '+language+' '+tour.steps.length);
    console.log(`${tour.id} ${language}: ${tour.steps.length} steps, end, restart and keyboard exit`);
  } finally {
    await context.close();
  }
}

async function checkReviewBranches() {
  const tour = tours.find((entry) => entry.id === 'order-management');
  const page = await browser.newPage(options);
  page.setDefaultTimeout(20_000);
  try {
    const root = await openTour(page, tour);
    await root.locator('.sgt-tip--main:visible').waitFor();
    const before = await operationalData(page);
    await page.getByTestId('rail-left-open').click();
    const queue = page.getByTestId('pending-section-toggle');
    await root.locator('[data-sgt="next"]:visible').waitFor();
    await queue.click();
    await page.waitForFunction(() => {
      const live=document.querySelector('.sgt-live')?.textContent || '';
      return live.includes('Unallocated Orders') && !live.includes('opens a draft');
    });
    await root.locator('[data-sgt="next"]').click();
    const notice = root.locator('.sgt-card--unavailable');
    await notice.waitFor();
    assert.match(await notice.innerText(), /unallocated order/i);
    await notice.getByRole('button', { name: 'Continue' }).click();
    const map = tour.steps.findIndex((step) => step.prompts[0].target === 'om-view-toggle');
    await page.locator(`${rootSelector}[data-step="${map + 1}"][data-state="step"]`).waitFor();
    console.log('order-management: collapsed queue offers Continue and resumes at Map / List');

    await root.locator('[data-sgt="next"]').click();
    await page.getByTestId('rail-right-open').click();
    const practice = root.getByRole('group', { name: 'Practice selection' });
    await practice.waitFor();
    const retained = practice.getByRole('listitem').filter({ hasText: 'Example 01' });
    const unavailable = practice.getByRole('listitem').filter({ hasText: 'Example 02' });
    assert.match(await retained.innerText(), /Available/);
    assert.match(await unavailable.innerText(), /Assigned elsewhere/);
    await page.keyboard.press('Shift+Tab');
    const remove = practice.getByRole('button', { name: 'Remove from example' });
    assert(await remove.evaluate((button) => button === document.activeElement));
    await page.keyboard.press('Enter');
    await unavailable.waitFor({ state: 'detached' });
    assert.equal(await retained.count(), 1);
    assert.match(await practice.getByRole('status').innerText(), /Example 02 removed.*Example 01 is still selected/);
    await page.keyboard.press('Tab');
    assert(await root.locator('[data-sgt="next"]').evaluate((button) => button === document.activeElement));
    await page.keyboard.press('Shift+Tab');
    assert(await practice.getByRole('status').evaluate((status) => status === document.activeElement));
    await page.keyboard.press('Tab');
    assert(await root.locator('[data-sgt="next"]').evaluate((button) => button === document.activeElement));
    await page.keyboard.press('Enter');
    console.log('order-management: sample removal retains the available order and Next remains keyboard accessible');

    await page.getByTestId('om-view-toggle').getByRole('radio', { name: 'List' }).click();
    await page.getByTestId('om-runsheet-overview').waitFor();
    const openRail = page.getByTestId('rail-left-open');
    if (await openRail.isVisible()) await openRail.click();
    const sheets = page.getByTestId('runsheet-section-toggle');
    if ((await sheets.getAttribute('aria-expanded')) === 'false') await sheets.click();
    await page.getByTestId('runsheet-filter').locator('[data-value="idle"]').click();
    await page.getByTestId('runsheet-list').getByRole('button', { name: /free driver$/i }).first().click();
    await page.getByTestId('om-detail-idle').waitFor();
    await notice.waitFor();
    assert.match(await notice.innerText(), /no run sheet/i);
    await notice.getByRole('button', { name: 'Finish' }).click();
    await root.locator('.sgt-card--end').waitFor();
    assert.deepEqual(await operationalData(page), before, 'Practice or fallback changed operational data');
    console.log('order-management: idle-driver detail offers Finish');
  } finally {
    await page.close();
  }
}

async function checkMapGuide() {
  const tour = tours.find((entry) => entry.id === 'order-management');
  const step = tour.steps.findIndex((item) => item.guide === 'markers') + 1;
  assert(step > 0, 'The Order Management tour links to its markers guide');
  const page = await browser.newPage(options);
  try {
    const root = await openTour(page, tour, step);
    const link = root.getByRole('link', { name: /Map controls guide/ });
    await link.waitFor();
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 790 });
      await page.waitForFunction(() => {
        const tips = [...document.querySelectorAll('.sgt-tip')]
          .filter((tip) => getComputedStyle(tip).visibility === 'visible')
          .map((tip) => tip.getBoundingClientRect())
          .filter((box) => box.width > 0 && box.height > 0);
        return tips.length >= 2 && tips.every((a, index) => tips.slice(index + 1).every((b) =>
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
      }, undefined, { timeout: 5000 });
    }
    const [guide] = await Promise.all([page.waitForEvent('popup'), link.click()]);
    await guide.getByRole('heading', { name: 'Map controls', exact: true }).waitFor();
    assert.equal(guide.url(), new URL('tour/map-guide.html#markers', base).href);
    await guide.close();
    assert.equal(await root.getAttribute('data-step'), String(step));
    console.log('order-management: map prompts fit desktop and laptop; the guide keeps the tour step');
  } finally {
    await page.close();
  }
}

// Insight (11 Dec 2026): the guide follows the demo's own language setting (Profile › Language). Mid-guide the
// visitor goes to Profile, picks 繁體中文 and comes back: the same step shows in Chinese, and the metric and the
// drivers search are kept. A control that goes away shows the engine's own "can't find" card, in Chinese too.
async function checkInsightLanguage(metric) {
  const chartId = metric==='distanceDriven' ? 'driver-distance-chart' : 'driver-hours-chart';
  const tour = tours.find((entry) => entry.id === 'insight');
  const index = tour.steps.findIndex((step) => step.prompts[0].target === 'insight-driver-search');
  assert(index > 0, 'The Insight tour teaches the drivers search');
  const number = index + 1;
  const page = await browser.newPage(options);
  page.setDefaultTimeout(20_000);
  try {
    const link = new URL('insight/', base);
    link.searchParams.set('metric', metric);
    link.searchParams.set('tour', 'insight');
    link.searchParams.set('step', String(number));
    await page.goto(link.href, { waitUntil: 'domcontentloaded' });
    const root = page.locator(`${rootSelector}[data-tour="insight"]`);
    const at = (state) => page.locator(`${rootSelector}[data-tour="insight"][data-step="${number}"][data-state="${state}"]`);
    await at('step').waitFor();
    await page.getByTestId(chartId).waitFor();
    assert.equal((await page.getByTestId('insight-card-value-'+metric).textContent()).trim(),'By driver');
    assert.ok(await page.getByTestId(chartId).locator('g[data-driver]').count() > 0);
    assert.equal(await page.getByTestId('insight-row-all').count(),0);
    assert.ok(await page.getByTestId('insight-driver-table').locator('[data-cell]').count() > 0);
    await page.getByTestId('insight-driver-search').fill('Dale');
    await page.waitForFunction(() => new URLSearchParams(location.search).get('dq') === 'Dale');
    await page.getByTestId('account-button').click();
    await page.getByTestId('account-profile').click();
    await page.getByTestId('pref-language').getByText('繁體中文').click();
    await page.goBack();
    await at('step').waitFor();
    const text = tour.steps[index].prompts[0].textZh.replaceAll('**', '');
    await page.waitForFunction((want) => document.querySelector('.sgt-tip--main .sgt-tip__text')?.textContent === want, text);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'zh-Hant-TW');
    assert.equal((await root.locator('.sgt-tip--main [data-sgt="next"]').textContent()).trim(), '下一步 →');
    assert.equal((await root.locator('.sgt-tip--main [data-sgt="back"]').textContent()).trim(), '上一步');
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get('metric'), metric);
    assert.equal(params.get('dq'), 'Dale');
    assert.equal(await page.getByTestId('insight-driver-search').inputValue(), 'Dale');
    assert.equal(await page.getByTestId('insight-card-'+metric).getAttribute('aria-pressed'), 'true');
    assert.equal((await page.getByTestId('insight-card-value-'+metric).textContent()).trim(),'依司機');
    await page.getByTestId(chartId).waitFor();
    console.log('insight: language change in Profile keeps the step, the metric and the drivers search, in Chinese');
    // GPS Route Coverage (Routing Plan's first card) has no drivers search: the step's control is gone.
    const routing = page.getByTestId('insight-tab-routing');
    await routing.click();
    assert.equal(await page.getByTestId('insight-driver-search').inputValue(), 'Dale', 'outside click must not switch tab');
    await at('step').waitFor();
    // Also exercise recovery if the app changes state independently of the visitor.
    await routing.evaluate(el => el.click());
    await at('lost').waitFor({ timeout: 10_000 });
    assert.match(await root.locator('.sgt-card--lost').innerText(), /找不到「搜尋司機姓名」/);
    // Back on a tab with the drivers search (the visitor scrolls to it): the step comes back.
    await page.getByTestId('insight-tab-delivery').evaluate(el => el.click());
    await page.getByTestId('insight-driver-search').scrollIntoViewIfNeeded();
    await at('step').waitFor({ timeout: 10_000 });
    console.log('insight: a missing control shows the Chinese "can\'t find" card and the step comes back with it');
  } finally {
    await page.close();
  }
}

// Roster (11 Dec 2026): the guide stopped at "Can't find This week" with the shift editor open. On the This week step
// the visitor opened Assign Shifts (it sits in the ringed Shift Assignments) and scrolled the panel. The step now ends
// once the editor is open and the guide waits on Assign All; a control scrolled out of view offers "Show it". Opened
// with `lang=zh-TW`, the guide is in Chinese on the Roster, which the demo itself shows in English.
// calibration: deleting `skipWhen: EDITOR,` from the This week step (src/tours/roster.js) turned this red (the guide never
// reached Assign All); `const hidden = false;` in showLost (src/engine.js) turned it red at Show it; both restored
// byte-identical (cmp) and re-injected, green again.
async function checkRosterEditorOpenedEarly() {
  const tour = tours.find((entry) => entry.id === 'roster');
  const week = tour.steps.findIndex((step) => step.prompts[0].target === 'roster-panel-week') + 1;
  const assign = tour.steps.findIndex((step) => step.prompts[0].target === 'roster-shifts-select-all') + 1;
  assert(week > 0 && assign > week, 'The Roster tour explains This week, then Assign All');
  const page = await browser.newPage(options);
  page.setDefaultTimeout(20_000);
  try {
    const link = new URL('roster/', base);
    link.searchParams.set('tour', 'roster');
    link.searchParams.set('lang', 'zh-TW');
    await page.goto(link.href, { waitUntil: 'domcontentloaded' });
    const root = page.locator(`${rootSelector}[data-tour="roster"]`);
    const at = (number, state = 'step') => page.locator(`${rootSelector}[data-tour="roster"][data-step="${number}"][data-state="${state}"]`);
    for (let number = 1; number < week; number += 1) {
      await at(number).waitFor();
      if (tour.steps[number - 1].advanceOn === 'click') await page.locator(toSelector(tour.steps[number - 1].prompts[0].target)).first().click();
      else await root.locator('.sgt-tip--main [data-sgt="next"]').click();
    }
    await at(week).waitFor();
    assert.equal((await root.locator('.sgt-tip--main [data-sgt="next"]').textContent()).trim(), '下一步 →');
    await page.getByTestId('roster-panel-assign-shifts').click();
    await at(assign).waitFor({ timeout: 10_000 });
    await page.waitForTimeout(4500);
    assert.equal(await root.getAttribute('data-step'), String(assign), 'the guide stays on Assign All');
    assert.equal(await root.getAttribute('data-state'), 'step', 'Assign All is on screen, not lost');
    assert.equal(await root.locator('.sgt-tip--main .sgt-tip__text').textContent(), tour.steps[assign - 1].prompts[0].textZh.replaceAll('**', ''));
    console.log('roster: Assign Shifts opened on the This week step moves the guide on to Assign All, in Chinese');
    await page.getByTestId('roster-panel-shifts').hover();
    for (let turn = 0; turn < 6; turn += 1) await page.mouse.wheel(0, 400);
    await at(assign, 'lost').waitFor({ timeout: 10_000 });
    const reveal = root.locator('.sgt-card--lost [data-sgt="reveal"]');
    assert.equal((await reveal.textContent()).trim(), '顯示位置');
    await reveal.click();
    await at(assign).waitFor({ timeout: 10_000 });
    assert.equal(await page.getByTestId('roster-shifts-select-all').isVisible(), true);
    console.log('roster: Assign All scrolled out of view offers Show it, which brings the step back');
  } finally {
    await page.close();
  }
}

// Clicking Assign is optional during the tour. A real click must reveal the
// current draft, not the previous receipt, and never submit anything.
// Use a gap with two distinct estimates so swapping the cards cannot pass unnoticed.
async function checkReplanDraft(zh,view) {
  const page=await browser.newPage({...options,viewport:{width:1440,height:900}});
  page.setDefaultTimeout(15000);
  const id=key=>page.getByTestId(key);
  try {
    const url=new URL('run-management/order-management/?run=48213',base);
    url.searchParams.set('view',view);
    url.searchParams.set('lang',zh?'zh-TW':'en');
    if(view==='list')url.searchParams.set('sheet','48214');
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await id('om-board').waitFor();
    if(await id('rail-left-open').isVisible())await id('rail-left-open').click();
    await id('pending-check-S0170061').click();
    await id('om-bar-assign').click();
    await id('om-receiving-run').selectOption('plan-48214');
    await id('om-position-by-address').selectOption(JSON.stringify(['48214-wh-a','48214-s1']));
    const group=id('om-placement-bar').getByRole('radiogroup');
    const replan=group.getByTestId('route-tile-replan');
    const estimate=await replan.locator('strong').innerText();
    assert.notEqual(await group.getByTestId('route-tile-legs').locator('strong').innerText(),estimate);
    const before=await operationalData(page);
    await replan.click();
    assert.deepEqual(await operationalData(page),before);
    await id('om-stage').click();
    const panel=id(view==='list'?'om-detail-panel':'om-map-col');
    const staged=panel.getByTestId('om-staged');
    await staged.waitFor();
    assert.equal(await id('om-staged').count(),1);
    await page.reload({waitUntil:'domcontentloaded'});
    await staged.waitFor();
    assert((await staged.innerText()).includes(estimate.replace(' · ',' / ')));
    await staged.getByTestId('om-assign-selected').click({trial:true});
    await id('om-resume-0').click();
    assert.equal(await replan.getAttribute('aria-checked'),'true');
    assert.equal(await replan.locator('strong').innerText(),estimate);
  } finally {await page.close();}
}

async function checkPlacementDraft() {
  const page = await browser.newPage({ ...options, viewport: { width: 1680, height: 900 } });
  page.setDefaultTimeout(15000);
  try {
    const url = new URL('run-management/order-management/?tour=dispatcher-day&step=6', base);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    const guide = page.locator(rootSelector + '[data-tour="dispatcher-day"][data-step="7"]');
    await page.locator(rootSelector + ' .sgt-tip--main:visible').waitFor();
    const left = page.getByTestId('rail-left-open');
    if (await left.isVisible()) await left.click();
    await guide.locator('.sgt-tip--main').waitFor();
    const assign = page.locator('[data-testid^="pending-order-add-"]:visible').first();
    const order = (await assign.getAttribute('data-testid')).slice('pending-order-add-'.length);
    const before = await operationalData(page);
    await assign.click();
    const dock = page.getByTestId('om-placement-bar');
    await dock.waitFor();
    const draft = page.getByTestId('pending-tray').getByTestId('om-assignment-draft');
    await draft.waitFor();
    assert((await draft.innerText()).includes(order), 'Changes identifies the current order');
    assert.match(await draft.innerText(), /Draft/);
    assert.equal(await page.getByTestId('changes-empty').isVisible(), false);
    await guide.locator('.sgt-tip--main').waitFor({ state: 'hidden' });
    assert.equal(await guide.locator('.sgt-live').textContent(), '', 'previous guidance silent while choosing a route');
    assert.equal(await guide.locator('.sgt-ring[data-placed]').count(), 0);
    const history = await page.getByTestId('recent-actions').allTextContents();
    const driver = dock.locator('.om-placement-fields select');
    if (await driver.count() && await driver.locator('option').count() > 1) {
      await driver.selectOption({ index: 1 });
      await dock.getByTestId('target-shift').waitFor();
      const name = await driver.locator('option:checked').textContent();
      await draft.getByText(name, { exact: false }).first().waitFor();
      assert.match(await draft.innerText(), /shift/i);
    }
    await dock.getByRole('button', { name: 'Cancel', exact: true }).click();
    await draft.waitFor({ state: 'detached' });
    await guide.locator('.sgt-tip--main').waitFor();
    assert.match(await guide.locator('.sgt-live').textContent(), /Unallocated Orders/i);
    assert.deepEqual(await page.getByTestId('recent-actions').allTextContents(), history);
    assert.deepEqual(await operationalData(page), before, 'Assign then Cancel must not write operations');
    console.log('OM: live assignment draft, guide pause, cancellation and resume');
  } finally {
    await page.close();
  }
}

// Follow the optional actions that change the controls under a running guide.
// Use an isolated context and leave without submitting or saving anything.
async function optionalActions() {
  for (const [key, first] of [['order-status', 8], ['route-planning', 8]]) {
    const page = await browser.newPage(options);
    page.setDefaultTimeout(15000);
    try {
      const tour = tours.find(t => t.id === key);
      const root = await openTour(page, tour, 1, true);
      const at = n => page.locator(rootSelector + '[data-tour="' + key + '"][data-step="' + n + '"][data-state="step"]');
      const id = k => page.getByTestId(k);
      for (let n = 1; n < first; ++n) {
        await at(n).waitFor();
        const st = tour.steps[n-1];
        if (st.advanceOn === 'click') await page.locator(toSelector(st.prompts[0].target)).filter({visible:true}).first().click();
        else await page.keyboard.press('Enter');
      }
      await at(first).waitFor();
      const before = await operationalData(page);
      if (key === 'order-status') {
        await id('os-quick-report').click();
        await at(9).waitFor();
        await page.locator(toSelector(tour.steps[8].prompts[0].target)).first().click();
        await at(10).waitFor();
        assert(await id('re-add').isDisabled());
        await id('re-form').locator('textarea').fill('Demo only: one item missing');
        await id('re-add').click();
        await id('re-entry-0').waitFor();
        assert(await id('re-submit').isEnabled());
        await at(11).waitFor();
        await id('re-close').click();
        await at(12).waitFor();
        assert.equal(await id('re-dialog').count(), 0);
      } else {
        await id('rp-rules-edit').click();
        const rules = id('rp-rules-form').locator('input[type=checkbox]');
        assert.equal(await rules.count(), 3);
        await rules.first().press('Space');
        assert(await id('rp-shift-apply').isEnabled());
        await id('rp-shift-cancel').click();
        await root.locator('.sgt-card--unavailable [data-sgt="continue"]').click();
        await at(10).waitFor();
        assert.equal(await id('rp-shift-editor').count(), 0);
      }
      assert.deepEqual(await operationalData(page), before, key + ' draft leaked');
      console.log(key, 'optional action recovered, no saved change');
    } finally {
      await page.close();
    }
  }
}

// Exercise the real unsupported-map branch, not a fabricated success state.
async function checkMapUnavailable() {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(15000);
  try {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (/webgl/i.test(type)) return null;
        return original.call(this, type, ...args);
      };
    });
    await page.goto(new URL('run-management/order-management/?tour=dispatcher-day&step=6&lang=zh-TW', base).href,
      { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="om-map-col"] [data-map-state="failed"]').waitFor();
    await page.locator(rootSelector + ' .sgt-tip--main:visible').waitFor();
    const left = page.getByTestId('rail-left-open');
    if (await left.isVisible()) await left.click();
    const tip = page.locator(rootSelector + '[data-step="7"] .sgt-tip--main');
    await tip.waitFor();
    const before = await operationalData(page);
    const assign = page.locator('[data-testid^="pending-order-add-"]:visible').first();
    const order = (await assign.getAttribute('data-testid')).slice('pending-order-add-'.length);
    await assign.click();
    if (await page.locator('[data-testid="om-board"][data-native-placement="address"]').count()) {
      const bar=page.getByTestId('om-placement-bar');
      await bar.waitFor();
      assert((await bar.innerText()).includes(order));
      const runs=bar.getByTestId('om-receiving-run');
      await runs.selectOption('plan-48214');
      const positions=bar.getByTestId('om-position-by-address');
      await positions.waitFor();
      assert(await positions.locator('option:enabled').count()>0);
      assert.equal(await page.getByTestId('om-insertion-gap').count(),0);
      assert.deepEqual(await operationalData(page),before);
      await bar.locator('.om-placement-header button').click();
      await bar.waitFor({state:'detached'});
    } else {
      const notice = page.getByTestId('om-assignment-blocked');
      await notice.waitFor();
      assert((await notice.innerText()).includes(order));
      assert.match(await notice.innerText(), /尚未指派/);
      await page.keyboard.press('Escape');
      await notice.waitFor({state:'detached'});
    }
    await tip.waitFor();
    assert.equal(await page.getByTestId('om-assignment-draft').count(), 0);
    assert.deepEqual(await operationalData(page), before);
    console.log('OM: map unavailable, order identified, no draft or write, guide resumed');
  } finally {
    await page.close();
  }
}

// Exercise both choices in an isolated sample session. Never commit the change.
async function checkDelayDelivery() {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(12000);
  try {
    const id = key => page.getByTestId(key);
    await page.goto(new URL('run-management/order-status/', base).href, {waitUntil:'domcontentloaded'});
    await id('os-stage-pickup').click();
    await id('os-row-S0170024').click();
    await id('os-quick-delay').waitFor();
    const before = await operationalData(page);
    for (const dated of [false, true]) {
      await id('os-quick-delay').click();
      const field = id('om-requested-date');
      await field.waitFor();
      assert.match(await field.innerText(), /optional/i);
      if (dated) {
        await field.locator('[aria-pressed]').last().click();
        assert((await field.locator('input').inputValue()).length > 0);
      } else {
        const input = field.locator('input');
        await input.fill('invalid');
        await input.press('Tab');
        await field.getByRole('alert').waitFor();
        assert(await id('om-reschedule-date-next').isDisabled());
        await input.fill('');
        await input.press('Tab');
      }
      await id('om-reschedule-date-next').click();
      await id('change-review-confirm').waitFor();
      assert.match(await id('change-review-confirm').innerText(), /delay delivery/i);
      const copy = await id('change-review').innerText();
      assert.match(copy, /Unallocated Orders/i);
      assert.match(copy, dated ? /requested date|requested delivery date/i : /no delivery date/i);
      await id('change-review-back').click();
      await id('change-review-confirm').waitFor({state:'hidden'});
    }
    assert.deepEqual(await operationalData(page), before);
    await page.goto(new URL('run-management/order-management/', base).href, {waitUntil:'domcontentloaded'});
    await id('om-view-toggle').locator('button[data-value="list"]').click();
    await id('om-overview-plan-48214').click();
    const row = id('stop-list-plan-48214').locator('[data-testid^="stop-row-"]').filter({hasText:'S0170024'}).first();
    await row.waitFor();
    assert.equal(await row.getByRole('button',{name:/^Delay Delivery$/i}).count(), 1);
    assert.doesNotMatch(await row.innerText(), /Return to Unallocated/i);
    console.log('Carrier: single Delay Delivery, invalid date blocked, both reviews and safe cancellation passed');
  } finally {
    await page.close();
  }
}

// Smoke: call await checkOMHandover(false); await checkOMHandover(true);
// Requires working demo map. No persistent operation, including no final Assign.
async function checkOMHandover(zh) {
  const page = await browser.newPage({...options,viewport:{width:1680,height:900}});
  page.setDefaultTimeout(15000);
  try {
    const id=k=>page.getByTestId(k);
    const open=new URL('run-management/order-management/',base);
    if(zh)open.searchParams.set('lang','zh-TW');
    await page.goto(open.href,{waitUntil:'domcontentloaded'});
    await id('om-view-toggle').locator('button[data-value="list"]').click();
    await id('om-overview-plan-48214').click();
    const row=id('stop-list-plan-48214').locator('[data-testid^="stop-row-"]').filter({hasText:'S0170025'}).first();
    await row.waitFor();
    const before=await operationalData(page);
    await row.getByRole('button',{name:/^(Change Driver|改派司機|更換司機)$/i}).first().click();
    const dock=id('om-placement-bar');
    await dock.waitFor();
    const receiving=id('om-receiving-run');
    const labels=await receiving.locator('option').allTextContents();
    const onRoute=labels.findIndex(label=>label.includes(zh?'配送中':'On route'));
    assert(onRoute>0,'an eligible on-route receiver must be selectable');
    await receiving.selectOption({index:onRoute});
    await id('om-handover-notice').waitFor();
    await id('om-scan-review').waitFor();
    await id('om-stop-position').selectOption({index:1});
    const apply=id('om-placement-apply');
    assert.equal(await apply.isDisabled(),true);
    await id('om-override-scan').click();
    assert.equal(await apply.isEnabled(),true);
    assert.equal((await apply.textContent()).trim(),zh?'指派':'Assign');
    assert.equal(await id('om-route-recommendation').count(),1);
    const keep=dock.getByTestId('route-tile-legs'),replan=dock.getByTestId('route-tile-replan');
    assert.equal(await dock.locator('input[name="route-policy"]').count(),0);
    assert.equal(await keep.getByTestId('om-route-recommendation').count(),1);
    await replan.click();
    assert.equal(await replan.getAttribute('aria-checked'),'true');
    assert.equal(await keep.getByTestId('om-route-recommendation').count(),1);
    await replan.press('ArrowLeft');
    assert.equal(await keep.getAttribute('aria-checked'),'true');
    assert(await keep.evaluate(el=>el===document.activeElement));
    assert.deepEqual(await operationalData(page),before);
    await page.setViewportSize({width:390,height:720});
    await keep.scrollIntoViewIfNeeded();
    for (const tile of [keep,replan]) {
      assert(await tile.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
    }
    await apply.click({trial:true});
    await id('om-keep-scanned').scrollIntoViewIfNeeded();
    await id('om-keep-scanned').click();
    await dock.waitFor({state:'hidden'});
    assert.deepEqual(await operationalData(page),before);
  } finally {await page.close();}
}

async function checkBookmarks(zh) {
  const page=await browser.newPage(options);
  try {
    for (const task of ['place','batch','recover','transfer']) {
      const language=zh?'zh-TW':'en';
      await page.goto(new URL('tour/dispatch.html?task='+task+'&lang='+language,base).href);
      const board=page.getByTestId('om-board');
      await board.waitFor({timeout:10000});
      const url=new URL(page.url());
      assert(url.pathname.endsWith('/run-management/order-management/'));
      assert.equal(url.searchParams.get('lang'),language);
      assert.equal(await board.getAttribute('data-view'),task==='transfer'?'list':'map');
      if (task==='transfer') await page.getByTestId('stop-list-plan-48214').getByTestId('order-line-S0170025').waitFor();
    }
  } finally { await page.close(); }
}

async function checkDispatchExample(zh) {
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage();
    const requests=[];
    page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))requests.push(r.method());});
    page.setDefaultTimeout(10000);
    // Keep the scripted failure cases isolated from the shipped demo.
    const fixture=new URL('https://practice.invalid/dispatch.html?task=place&lang='+(zh?'zh-TW':'en'));
    await page.route('https://practice.invalid/**',route=>{
      const name=new URL(route.request().url()).pathname.slice(1);
      if(!['dispatch.html','dispatch.js','dispatch.css'].includes(name))return route.abort();
      return route.fulfill({path:fileURLToPath(new URL('../tests/fixtures/'+name,import.meta.url))});
    });
    const response=await page.goto(fixture.href);
    assert.equal(response.status(),200);
    const button=k=>page.locator('[data-action="'+k+'"]');
    const click=async (...keys)=>{for(const k of keys)await button(k).click();};
    const matches=async (en,tw)=>{const body=await page.locator('main').innerText();assert(body.includes(zh?tw:en),body);};
    await click('choose','gap2','lang','lang','now');
    await matches('Assigned · Stop 3','已指派 · 第 3 站');
    await click('again','choose','gap2','stage','second','overlap');
    assert.equal(await page.locator('[data-action^="sim"]').count(), 0);
    await matches('Neither draft changed','兩份草稿都沒有變更');
    await click('review','commit');
    assert.equal(await page.locator('.results .ok').count(),2);
    await click('again','second','review','checkb','commit','transfer','batch');
    await matches('Review remaining draft','核對剩下的草稿');
    await page.reload();
    await click('resume');
    assert.equal(await button('checka').count(),0);
    assert.equal(await button('checkb').count(),1);
    await click('commit');
    assert.equal(await page.locator('.results .ok').count(),2);
    await click('transfer','pick','receive','keep','send');
    await matches('S0170025 stays with Sophie','S0170025 仍由 Sophie 配送');
    await click('again','pick','receive','handover','depot');
    await matches('Recommendation: keep existing stop order','建議保留原有站點順序');
    assert.equal(await button('preserve').getAttribute('aria-pressed'),'true');
    await click('replan');
    assert.equal(await button('replan').getAttribute('aria-pressed'),'true');
    await click('send');
    await matches('Original scan kept','已保留原始掃描紀錄');
    await matches('No pickup receipt yet','尚未收到取貨確認');
    await click('recover','stock','remain','final');
    await matches('The order was not deleted','訂單仍保留在系統中');
    await click('again','changed','refresh','redo','final');
    await matches('Updated address','新地址');
    await click('again','changed','exclude','remain','final');
    await matches('Removed from this draft only','只從這份草稿移除');
    await click('again','unknown','status');
    await matches('No retry needed','不必重送');
    for (const actions of [['conflict','syncOrder','remain'],['route','recalculate','redo'],['unavailable','replace','redo'],['offline','reconnect','readback','remain']]) {
      await click('again',...actions,'final');
      assert.equal(await button('final').count(),0);
    }
    await click('batch','again','second','review','dropa','cancelDrop','dropb','confirmDrop');
    await page.reload();
    assert.equal(await button('checkb').count(),0);
    await click('commit');
    assert.equal(await page.locator('.results .ok').count(),1);
    assert.deepEqual(requests,[]);
    assert.deepEqual(await operationalData(page),{});
    console.log('OM practice: position, automatic parallel checks, remaining-stop choices, overlap, both scan choices, stock, address and receipts passed',zh?'zh-TW':'en');
  } finally {await context.close();}
}

try {
  const additional = await Promise.allSettled([
    (async()=>{await checkEdits(browser,base,options)})(),
    checkCoverage(browser,base,options),
  ]);
  const errors=additional.filter(r=>r.status==='rejected').map(r=>r.reason);
  if(errors.length)throw new AggregateError(errors,'Carrier practice checks failed');
  await checkExpressMove(browser,base,options);
  for(const active of [false,true])await checkOnRouteSplit(browser,base,options,active);
  for(const again of [true,false])await checkMovingRuns(browser,base,options,again);
  for(const zh of [false,true]) for(const active of [true,false]) await checkScannedMove(browser,base,options,zh,active);
  await checkBookmarks(false);
  await checkBookmarks(true);
  await checkDispatchExample(false);
  await checkDispatchExample(true);
  await checkOMHandover(false);
  await checkOMHandover(true);
  await checkPlacementDraft();
  for(const zh of [false,true])for(const view of ['map','list'])await checkReplanDraft(zh,view);
  await checkActive(browser,base,options);
  for (const metric of ['hoursWorked','distanceDriven']) await checkInsightLanguage(metric);
  await optionalActions();
  const priority = t => t.restartFresh || ['route-planning','run-sheets','insight','dispatcher-day'].includes(t.id);
  for (const tour of tours.filter(priority)) { await walk(tour); await walk(tour, true); }
  await checkDelayDelivery();
  const failures = await practice(browser, base, options, false);
  await checkMapUnavailable();
  for (const tour of tours.filter(t=>!priority(t))) await walk(tour);
  for (const tour of tours.filter(t=>!priority(t))) await walk(tour, true);
  await checkRosterEditorOpenedEarly();
  await checkReviewBranches();
  await checkMapGuide();
  failures.push(...await practice(browser, base, options, true));
  assert.deepEqual(failures, [], 'Desktop practice tasks must pass before publishing');
} finally {
  await browser.close();
}
