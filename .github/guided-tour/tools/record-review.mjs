import { mkdirSync, writeFileSync, renameSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';
import { toSelector } from '../src/anchors.js';
import { tours } from '../src/tours/index.js';

const base = new URL('https://melissa-frontend-holieninnovation.github.io/senditgo-carrier-demo/');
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
    /^sg-v3-proto:(operations|regions|shifts|leaves|trays|unconfirmed):/.test(key))));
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

async function walk(tour, zh = false) {
  const language = zh ? 'zh-TW' : 'en';
  console.log('Checking', tour.id, language);
  let selected;
  const context = await begin(tour.id,options.viewport);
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
    let inspected;
    let factsSeen = false;
    for (const [index, step] of tour.steps.entries()) {
      const number = index + 1;
      const active = page.locator(`${rootSelector}[data-tour="${tour.id}"][data-step="${number}"][data-state="step"]`);
      await active.waitFor();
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
        if (number === 7) assert.equal(await target.getAttribute('data-reorder'), 'true');
        if (number === 8) assert(await target.isDisabled(), 'simulate needs an actual move');
        if (number === 17) assert.match(route, /order-status\/S0170044$/);
      }
      if (tour.id === 'route-planning') {
        if (number === 3) assert.equal(await id('rp-shift-editor').count(), 1);
        if (number === 6) assert.equal(await target.getByRole('radio').count(), 6);
      }
      if (tour.id === 'insight' && number === 10) {
        const parts = await target.locator('.sb-seg[data-part]').evaluateAll(nodes =>
          nodes.map(n => [n.dataset.part, Number(n.style.flexGrow), getComputedStyle(n).backgroundColor]));
        assert.deepEqual(parts.map(p => p[1]), [2,1,1,2,1]);
        assert.equal(new Set(parts.map(p => p[2])).size, 5, 'distinguishable exception colours');
        for (const [key,,colour] of parts) {
          const swatch = target.locator('.sb-legend [data-part="' + key + '"] .sb-sw');
          assert.equal(await swatch.evaluate(el => getComputedStyle(el).backgroundColor), colour, key);
        }
      }

      const action = step.advanceOn === 'click' ? target : main.locator('[data-sgt="next"]');
      // A ringed checkbox row hands the focus to its checkbox, which Space toggles (Enter does not).
      assert.equal(await action.evaluate((element) => element === document.activeElement || element.contains(document.activeElement)), true, tour.id + ' keyboard focus at step ' + number);
      const box = await page.evaluate(() => document.activeElement.matches('input[type="checkbox"], input[type="radio"]'));
      await observe(page,'step '+number,action, true);
      await page.keyboard.press(box ? 'Space' : 'Enter');
    }
    await root.locator('.sgt-card--end').waitFor();
    assert.equal(await root.getByRole('heading').innerText(), zh ? tour.end.titleZh : tour.end.title);
    assert.deepEqual(await operationalData(page), before, tour.id + ' changed operational data');
    assert.deepEqual(writes, [], tour.id + ' sent a write request');
    if (tour.id === 'order-management') assert(factsSeen, 'OM must demonstrate inspection without selecting an order for dispatch');
    await observe(page,'end');
    await root.getByRole('button', { name: zh ? '重新開始' : 'Start again' }).click();
    await root.locator('.sgt-tip--main:visible').waitFor();
    await page.keyboard.press('Escape');
    await root.waitFor({ state: 'detached' });
    console.log('Aligned rings, visible copy and screen-reader text: '+tour.id+' '+language+' '+tour.steps.length);
    console.log(`${tour.id} ${language}: ${tour.steps.length} steps, end, restart and keyboard exit`);
  } finally {
    await finish(context);
  }
}

const rm = 'run-management/';
const om = rm + 'order-management/';
const sheet = '48214';
const id = (page, name) => page.getByTestId(name);
const view = (page, mode) => page.locator('[data-testid="om-view-toggle"] button[data-value="' + mode + '"]');
const rows = page => page.locator('[data-testid^="stop-row-"]');
const stopOrder = page => rows(page).evaluateAll(items => items.map(item => item.dataset.testid));
const byName = (page, name) => page.getByRole('button', { name });
const visible = async loc => loc.waitFor({ state: 'visible' });
const read = async loc => (await loc.innerText()).replace(/\s+/g,' ').trim();

async function openQueue(page) {
  await visible(id(page, 'om-view-toggle'));
  if (await id(page, 'rail-left-open').isVisible()) await perform(page,id(page, 'rail-left-open'),'click');
  await visible(id(page, 'pending-section-toggle'));
}
async function listSheet(page) {
  await perform(page,view(page, 'list'),'click');
  const open = id(page, 'om-overview-plan-' + sheet);
  await visible(id(page,'om-detail-panel'));
  if (await open.isVisible()) await perform(page,open,'click');
  else if (!(await id(page, 'stop-list-plan-' + sheet).isVisible())) {
    await perform(page,byName(page, /Sophie Taylor run sheet 48214/i),'click');
  }
  await visible(id(page,'stop-list-plan-' + sheet));
}
async function startDay({page, go, sample}) {
  await go('');
  await visible(id(page, 'stat-runs-link'));
  const queue = id(page, 'stat-pending');
  assert.match(await read(queue), /unallocated orders/i);
  await perform(page,queue,'click');
  await openQueue(page);
  await perform(page,id(page,'pending-select-' + sample),'click');
  await visible(id(page, 'om-order-summary-' + sample));
  await listSheet(page);
  assert((await stopOrder(page)).length >= 5);
  return sample + ', current plan ' + sheet;
}
async function assignment({page, go, sample, repeat}) {
  await go(om);
  await openQueue(page);
  const assign = id(page, 'pending-order-add-' + sample);
  await visible(assign);
  const size = async () => Number.parseInt(await id(page,'pending-count').getAttribute('aria-label'),10);
  const initial = await size();
  assert(initial > 0);
  if (repeat) {
    // A user changes their mind after selecting the insertion address.
    const history = await id(page,'recent-actions').allTextContents();
    await perform(page,assign,'click');
    await perform(page,byName(page, /^Sophie Taylor · Run Sheet 48214/),'click');
    const choice = id(page,'om-position-by-address');
    await visible(choice);
    await perform(page,choice,'selectOption',{index:1});
    await visible(id(page,'om-placement-apply'));
    await perform(page,id(page,'om-placement-bar').getByRole('button',{name:'Cancel',exact:true}),'click');
    await id(page,'om-assignment-draft').waitFor({state:'detached'});
    assert.equal(await size(),initial);
    assert.deepEqual(await id(page,'recent-actions').allTextContents(),history);
    await visible(assign);
    console.log('Edge: cancelled position leaves queue and history intact; retrying same order');
  }
  await perform(page,assign,'click');
  const draft = id(page, 'om-assignment-draft');
  await visible(draft);
  assert((await read(draft)).includes(sample));
  await perform(page,byName(page, /^Sophie Taylor · Run Sheet 48214/),'click');
  const position = repeat ? 2 : 3;
  const marker = byName(page, new RegExp('^Position ' + position + '\\.'));
  const chooser = id(page, 'om-position-by-address');
  await visible(chooser);
  const target = await marker.getAttribute('aria-label');
  if (repeat) await perform(page,chooser,'selectOption',{label: target});
  else await perform(page,marker,'click');
  await page.waitForFunction(label => Array.from(document.querySelectorAll('[data-testid="om-insertion-gap"]'))
    .some(b=>b.getAttribute('aria-label')===label && b.getAttribute('aria-pressed')==='true'),target);
  assert.equal(await chooser.locator('option:checked').textContent(),target);
  assert(await chooser.evaluate(el => el.getBoundingClientRect().right <= el.closest('.om-placement-dock').getBoundingClientRect().right + 1));
  await visible(id(page,'om-placement-apply'));
  await perform(page,page.getByText('Keep existing stop order', {exact:true}),'click');
  assert.match(await read(draft), /Sophie Taylor/);
  assert.equal(await size(), initial, 'not committed before Apply');
  await perform(page,id(page,'om-placement-apply'),'click');
  await draft.waitFor({state:'detached'});
  await visible(id(page,'recent-actions').getByText(/1 Order added to Sophie Taylor/i).first());
  assert.equal(await size(), initial - 1);
  assert.equal(await assign.count(), 0);
  await observe(page,'receipt');
  await page.reload({waitUntil:'domcontentloaded'});
  await openQueue(page);
  await listSheet(page);
  const row = rows(page).filter({has:id(page,'order-line-' + sample)});
  await visible(row);
  assert.equal(await row.count(), 1);
  const stop = (await row.getAttribute('data-testid')).slice('stop-row-'.length);
  assert.equal(await assign.count(), 0);
  await perform(page,row.locator('button[title^="Show "]').first(),'click');
  await perform(page,view(page, 'map'),'click');
  const pin = page.locator('[data-testid="map-stop"][data-stop-id="' + stop + '"]');
  const card = id(page,'om-stop-order-' + sample);
  await visible(pin);
  if (!(await card.isVisible())) await perform(page,pin,'click');
  await visible(card);
  assert.equal(await pin.getAttribute('data-route-key'), 'plan-' + sheet);
  assert((await read(card)).includes(sample));
  return sample + ' -> ' + sheet + ', position ' + position + ', queue ' + initial + ' -> ' + (initial-1) + ', same stop in List and Map after reload';
}
async function reorder({page, go, repeat}) {
  await go(om);
  await openQueue(page);
  await listSheet(page);
  const before = await stopOrder(page);
  await perform(page,view(page,'map'),'click');
  await perform(page,id(page,'om-map-reorder'),'click');
  const source = repeat ? 4 : 5;
  const pin = n => page.locator('[data-testid="reorder-pin"][data-stop-id="48214-s' + n + '"]');
  await perform(page,pin(source),'click');
  await perform(page,pin(2),'click');
  await perform(page,id(page,'reorder-move-before'),'click');
  assert((await read(id(page,'reorder-sequence-line'))).includes(source + ' → 2'));
  assert.equal((await read(pin(source))), String(source));
  await perform(page,id(page,'reorder-simulate'),'click');
  const notes = new Set();
  for (const choice of ['original','proposed','compare']) {
    const button = id(page,'route-change-view-' + choice);
    await perform(page,button,'click');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    notes.add(await read(id(page,'route-change-view-note')));
  }
  assert.equal(notes.size, 3);
  await perform(page,id(page,'route-change-back'),'click');
  await perform(page,id(page,'reorder-discard'),'click');
  await listSheet(page);
  assert.deepEqual(await stopOrder(page), before, 'original stop order restored');
  return source + ' before 2; original, proposed, compare and discard';
}
async function availability({page, go, repeat}) {
  await go('roster/');
  const jack = byName(page, /Jack Mitchell, .*Wednesday 11 November/);
  const editor = id(page, 'roster-panel-assign-shifts');
  const count = async () => Number.parseInt(await read(id(page,'roster-shifts-count')),10);
  const day = repeat ? 'Thu' : 'Fri';
  const pending = () => page.getByRole('switch',{name:day,exact:true}).and(page.locator('[aria-checked="true"]'));
  async function edit() {
    await visible(id(page, 'roster-week-board'));
    if (!(await editor.isVisible())) await perform(page,jack,'click');
    await perform(page,editor,'click');
    await visible(id(page,'roster-shifts-count'));
  }
  await edit();
  const original = await count();
  const adjust = async () => {
    await perform(page,id(page,'roster-shifts-select-all'),'click');
    const full = await count();
    assert(full > original);
    const saturday = page.getByRole('checkbox',{name:'All Days for NSW SAT'});
    await perform(page,saturday,'press','Space');
    assert.equal(await count(),full-1);
    const affected = await pending().count();
    assert(affected > 0);
    for (let i=0; i<affected; ++i) await perform(page,pending().first(),'click');
    assert.equal(await pending().count(),0);
    assert.equal(await count(),full - 1 - affected);
    return count();
  };
  const expected = await adjust();
  await perform(page,id(page,'roster-shifts-cancel'),'click');
  await perform(page,id(page,'unsaved-discard'),'click');
  await edit();
  assert.equal(await count(),original);
  assert.equal(await adjust(),expected);
  await perform(page,id(page,'roster-shifts-save'),'click');
  await visible(editor);
  await page.reload({waitUntil:'domcontentloaded'});
  await edit();
  assert.equal(await count(),expected);
  assert.equal(await pending().count(),0);
  assert(await id(page,'roster-shifts-save').isDisabled());
  return day + ' all shifts off; discard restored ' + original + ', saved and reopened ' + expected;
}
async function shift({page, go, repeat}) {
  await go(rm + 'route-planning/');
  await visible(id(page,'rp-times'));
  const timeline = await read(id(page,'rp-times'));
  assert(timeline.length > 0);
  const before = await read(id(page,'rp-rules-summary'));
  const open = page.locator('[data-testid^="rp-shift-open-"][aria-expanded="true"]').first();
  await perform(page,id(page,'rp-rules-edit'),'click');
  const rules = id(page,'rp-rules-form').locator('input[type=checkbox]');
  assert.equal(await rules.count(), 3);
  const rule = rules.nth(repeat ? 2 : 0);
  const checked = await rule.isChecked();
  await perform(page,rule,'press','Space');
  assert.notEqual(await rule.isChecked(),checked);
  assert(await id(page,'rp-shift-apply').isEnabled());
  const key = await open.getAttribute('data-testid');
  await perform(page,id(page,'rp-shift-cancel'),'click');
  await perform(page,id(page,key),'click');
  assert.equal(await read(id(page,'rp-rules-summary')),before);
  assert.equal(await read(id(page,'rp-times')),timeline);
  const swatches = id(page,'rp-map-colour').getByRole('radio');
  assert.equal(await swatches.count(),6);
  const colour = swatches.nth(repeat ? 4 : 1);
  await perform(page,colour,'click');
  assert.equal(await colour.getAttribute('aria-checked'),'true');
  return timeline.slice(0,140) + '; rules restored; preview ' + await colour.getAttribute('aria-label');
}
async function proof({page,go,repeat}) {
  const order = 'S0170005';
  await go(rm + 'order-status/');
  await perform(page,id(page,'os-stage-delivered'),'click');
  await perform(page,id(page,'os-row-' + order),'click');
  assert.equal(await id(page,'os-pod').getAttribute('data-pod'),'on-file');
  assert.equal(await id(page,'os-edit-order').count(),0);
  await perform(page,id(page,'os-quick-report'),'click');
  const items = page.locator('[data-testid^="re-sku-"]:enabled');
  await visible(items.first());
  const item = repeat ? items.last() : items.first();
  const sku = await read(item.locator('.sku-id'));
  await perform(page,item,'click');
  assert(await id(page,'re-add').isDisabled(), 'missing comment blocks entry');
  assert.equal(await id(page,'re-entry-0').count(),0);
  const note = repeat ? 'Sample repeat: item absent' : 'Sample only: one item missing';
  await perform(page,id(page,'re-form').locator('textarea'),'fill',note);
  await perform(page,id(page,'re-add'),'click');
  const entry = await read(id(page,'re-entry-0'));
  assert(entry.includes(sku));
  assert.match(entry,/missing\s*×\s*1/i);
  await perform(page,id(page,'re-submit'),'click');
  assert((await read(id(page,'re-confirm-body'))).includes(sku));
  await perform(page,id(page,'re-confirm'),'click');
  const receipt = await read(id(page,'re-readback'));
  assert(receipt.includes(note) && receipt.includes(sku));
  await perform(page,id(page,'re-done'),'click');
  await visible(id(page,'os-exceptions'));
  await page.reload({waitUntil:'domcontentloaded'});
  const recorded = await read(id(page,'os-exceptions'));
  assert(recorded.includes(note) && recorded.includes(sku));
  const run = await read(id(page,'os-open-runsheet'));
  await perform(page,id(page,'os-open-runsheet'),'click');
  await visible(id(page,'rs-order-' + order));
  assert((await read(id(page,'rs-order-' + order))).includes(order));
  return order + ', POD; missing ×1 submitted and recovered; ' + run;
}
async function metric({page,go,repeat}) {
  await go('insight/');
  const week = id(page,'insight-week');
  await visible(id(page,'insight-tabs'));
  const selected = await read(week);
  const range = await week.innerText();
  await perform(page,id(page,'insight-week-prev'),'click');
  await page.waitForFunction(old => !!document.querySelector('[data-testid="insight-week-home"]') && document.querySelector('[data-testid="insight-week"]')?.innerText !== old,range);
  assert.notEqual(await read(week),selected);
  await perform(page,id(page,'insight-week-next'),'click');
  await page.waitForFunction(old => document.querySelector('[data-testid="insight-week"]')?.innerText === old,range);
  assert.equal(await read(week),selected);
  const key = repeat ? 'distanceDriven' : 'hoursWorked';
  const card = id(page,'insight-card-' + key);
  await perform(page,card,'hover');
  const def = await read(id(page,'insight-help-' + key).locator('.ch-def'));
  assert.match(def,/planned/i);
  await perform(page,card,'click');
  const headline = await read(card);
  await visible(id(page,'insight-weekly-chart'));
  await perform(page,id(page,'insight-weekly-view-table'),'click');
  const records = id(page,'insight-weekly-table');
  const drivers = records.locator('tbody tr');
  await visible(drivers.first());
  const total = await drivers.count();
  const chosen = repeat ? drivers.last() : drivers.first();
  const name = await read(chosen.locator('td').first());
  assert.equal(await chosen.locator('td').count(),6);
  if (repeat) {
    const filter = id(page,'insight-weekly-search');
    await perform(page,filter,'fill','Nonexistentdriver');
    await page.waitForFunction(() => !document.querySelector('[data-testid="insight-weekly-table"] tbody tr td:nth-child(2)'));
    assert.equal(await read(card), headline);
    await perform(page,filter,'fill','');
    await page.waitForFunction(n=>document.querySelectorAll('[data-testid="insight-weekly-table"] tbody tr').length === n,total);
    console.log('Edge: cleared empty driver search restores all rows and retains fleet total');
  }
  await perform(page,id(page,'insight-weekly-search'),'fill',name);
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="insight-weekly-table"] tbody tr').length === 1);
  assert(total > 1);
  assert((await read(drivers.first())).includes(name));
  assert.equal(await read(card),headline);
  return selected + '; ' + headline.slice(0,90) + '; hover definition, chart and record search ' + total + ' -> 1';
}


async function express({page,go}) {
  await go(rm+'express-dispatch/');
  const check = name=>page.getByRole('checkbox',{name,exact:true});
  await perform(page,check('N 04 Sophie Taylor').first(),'press','Space');
  for (const suffix of ['26','27','28','30']) await perform(page,check('Move S01700'+suffix),'press','Space');
  assert.match(await read(id(page,'ed-kept-S0170025')),/scanned/i);
  assert.match(await read(id(page,'ed-kept-S0170029')),/hold/i);
  await perform(page,check('N 05 Noah Campbell'),'press','Space');
  await perform(page,byName(page,/Assign selected Orders/i),'click');
  const shift=page.getByRole('combobox',{name:'Shift',exact:true});
  await visible(page.getByText('Pick a Shift',{exact:true}).first());
  assert(await id(page,'ed-review').isDisabled());
  await perform(page,shift,'press','ArrowDown');
  await perform(page,shift,'press','Enter');
  await perform(page,check('Move S0170026'),'press','Space');
  assert(await id(page,'ed-review').isDisabled());
  await perform(page,check('Move S0170026'),'press','Space');
  await perform(page,id(page,'ed-review'),'click');
  const summary = await read(id(page,'ed-summary'));
  assert.match(summary,/S0170024/);assert.doesNotMatch(summary,/S0170026/);
  return 'Review only';
}

async function checkPlacementDraft() {
  const context=await begin('task-13',{width:1680,height:900});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  try {
    const url = new URL('run-management/order-management/?tour=dispatcher-day&step=6', base);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    const guide = page.locator(rootSelector + '[data-tour="dispatcher-day"][data-step="7"]');
    await page.locator(rootSelector + ' .sgt-tip--main:visible').waitFor();
    const left = page.getByTestId('rail-left-open');
    if (await left.isVisible()) await perform(page,left,'click');
    await guide.locator('.sgt-tip--main').waitFor();
    const assign = page.locator('[data-testid^="pending-order-add-"]:visible').first();
    const order = (await assign.getAttribute('data-testid')).slice('pending-order-add-'.length);
    const before = await operationalData(page);
    await perform(page,assign,'click');
    const dock = page.getByTestId('om-placement-bar');
    await dock.waitFor();
    const draft = page.getByTestId('pending-tray').getByTestId('om-assignment-draft');
    await draft.waitFor();
    assert((await draft.innerText()).includes(order), 'Changes identifies the current order');
    assert.match(await draft.innerText(), /Draft/);
    assert.equal(await page.getByTestId('changes-empty').isVisible(), false);
    await guide.locator('.sgt-tip--main').waitFor({ state: 'hidden' });
    const history = await page.getByTestId('recent-actions').allTextContents();
    const driver = dock.locator('select');
    if (await driver.count() && await driver.locator('option').count() > 1) {
      await perform(page,driver,'selectOption',{index:1});
      await dock.getByTestId('target-shift').waitFor();
      const name = await driver.locator('option:checked').textContent();
      await draft.getByText(name, { exact: false }).first().waitFor();
      assert.match(await draft.innerText(), /shift/i);
    }
    await perform(page,dock.getByRole('button',{name:'Cancel',exact:true}),'click');
    await draft.waitFor({ state: 'detached' });
    await guide.locator('.sgt-tip--main').waitFor();
    assert.deepEqual(await page.getByTestId('recent-actions').allTextContents(), history);
    assert.deepEqual(await operationalData(page), before, 'Assign then Cancel must not write operations');
    console.log('OM: live assignment draft, guide pause, cancellation and resume');
    await observe(page,'end');
  } finally {
    await finish(context);
  }
}
async function checkMapUnavailable() {
  const context=await begin('task-14',{width:1680,height:900});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  try {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (/webgl/i.test(type)) return null;
        return original.call(this, type, ...args);
      };
    });
    await page.goto(new URL('run-management/order-management/?tour=dispatcher-day&step=6', base).href,
      { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="om-map-col"] [data-map-state="failed"]').waitFor();
    await page.locator(rootSelector + ' .sgt-tip--main:visible').waitFor();
    const left = page.getByTestId('rail-left-open');
    if (await left.isVisible()) await perform(page,left,'click');
    const tip = page.locator(rootSelector + '[data-step="7"] .sgt-tip--main');
    await tip.waitFor();
    const before = await operationalData(page);
    const assign = page.locator('[data-testid^="pending-order-add-"]:visible').first();
    const order = (await assign.getAttribute('data-testid')).slice('pending-order-add-'.length);
    await perform(page,assign,'click');
    const notice = page.getByTestId('om-assignment-blocked');
    await notice.waitFor();
    assert((await notice.innerText()).includes(order));
    assert.match(await notice.innerText(), /not assigned|not been assigned|unassigned|not yet assigned/i);
    await observe(page,'blocked');
    await page.keyboard.press('Escape');
    await notice.waitFor({state:'detached'});
    await tip.waitFor();
    assert.equal(await page.getByTestId('om-assignment-draft').count(), 0);
    assert.deepEqual(await operationalData(page), before);
    console.log('OM: map unavailable, order identified, no draft or write, guide resumed');
    await observe(page,'end');
  } finally {
    await finish(context);
  }
}
const part=process.argv[2];
assert(['en','zh','practice','recovery'].includes(part));
let folder, shots, beginTime;
async function begin(name,viewport){
  folder='captures/'+name;
  mkdirSync(folder,{recursive:true});
  shots=[];
  const context=await browser.newContext({...options,viewport,serviceWorkers:'block',
    ...(!process.env.STILLS_ONLY?{recordVideo:{dir:folder,size:viewport}}:{})});
  await context.route('**/*',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
  beginTime=Date.now();
  return context;
}
async function finish(context){
  const p=context.pages()[0];
  const v=p?.video();
  await context.close();
  if(v)renameSync(await v.path(),folder+'/browser.webm');
}
async function observe(page,label,control,guide=false){
  await page.waitForTimeout(guide ? 420 : 550);
  const file=String(shots.length+1).padStart(2,'0');
  const t=Date.now()-beginTime;
  const rect=control ? await control.boundingBox({timeout:5000}) : null;
  const cues=await page.locator('.sgt-tip[data-placed] .sgt-tip__text').allTextContents();
  const title=control ? await control.evaluate(el=>el.getAttribute('aria-label')||el.getAttribute('data-testid')||el.innerText?.slice(0,70)) : null;
  await page.screenshot({path:folder+'/'+file+'.jpg',type:'jpeg',quality:94});
  shots.push({t,file,label,title,rect,cues,action:Date.now()-beginTime});
  writeFileSync(folder+'/steps.json',JSON.stringify(shots));
}
async function perform(page,control,action,...args) {
  await control.scrollIntoViewIfNeeded({timeout:12000});
  await observe(page,action,control);
  await control[action](...args);
}
const failed=[];
try{
  if(part==='recovery'){
    await checkPlacementDraft();
    await checkMapUnavailable();
  }else if(part==='practice'){
    for(const [i,task] of [startDay,assignment,reorder,availability,shift,proof,metric,express].entries()){
      const context=await begin('task-'+(i+5),{width:1680,height:900});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(17000);
        const go=async path=>{await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});assert.equal(new URL(page.url()).origin,base.origin);};
        const repeat=i===1||i===6;
        console.log(i,await task({page,go,repeat,sample:repeat?'S0170062':'S0170061'}));
        await observe(page,'end');
      }catch(e){failed.push(i+5);console.log(String(e).slice(0,450))}
      finally{await finish(context)}
    }
  }else{
    for (const tour of tours)try{await walk(tour,part==='zh')}catch(e){failed.push(tour.id);console.log(String(e).slice(0,480))}
  }
}finally{await browser.close()}
assert.deepEqual(failed,[]);
