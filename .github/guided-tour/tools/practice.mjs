// Desktop practice scenarios, with fresh browser data for every attempt.
// Only run against the isolated Carrier sample site. Never target Fleet.
import assert from 'node:assert/strict';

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
  if (await id(page, 'rail-left-open').isVisible()) await id(page, 'rail-left-open').click();
  await visible(id(page, 'pending-section-toggle'));
}
async function listSheet(page) {
  await view(page, 'list').click();
  const open = id(page, 'om-overview-plan-' + sheet);
  await visible(id(page,'om-detail-panel'));
  if (await open.isVisible()) await open.click();
  else if (!(await id(page, 'stop-list-plan-' + sheet).isVisible())) {
    await byName(page, /Sophie Taylor run sheet 48214/i).click();
  }
  await visible(id(page,'stop-list-plan-' + sheet));
}
async function startDay({page, go, sample}) {
  await go('');
  await visible(id(page, 'stat-runs-link'));
  const queue = id(page, 'stat-pending');
  assert.match(await read(queue), /unallocated orders/i);
  await queue.click();
  await openQueue(page);
  await id(page,'pending-select-' + sample).click();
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
    await assign.click();
    await byName(page, /^Sophie Taylor · Run Sheet 48214/).click();
    const choice = id(page,'om-position-by-address');
    await visible(choice);
    await choice.selectOption({index:1});
    await visible(id(page,'om-placement-apply'));
    await id(page,'om-placement-bar').getByRole('button',{name:'Cancel',exact:true}).click();
    await id(page,'om-assignment-draft').waitFor({state:'detached'});
    assert.equal(await size(),initial);
    assert.deepEqual(await id(page,'recent-actions').allTextContents(),history);
    await visible(assign);
    console.log('Edge: cancelled position leaves queue and history intact; retrying same order');
  }
  await assign.click();
  const draft = id(page, 'om-assignment-draft');
  await visible(draft);
  assert((await read(draft)).includes(sample));
  await byName(page, /^Sophie Taylor · Run Sheet 48214/).click();
  const position = repeat ? 2 : 3;
  const marker = byName(page, new RegExp('^Position ' + position + '\\.'));
  const chooser = id(page, 'om-position-by-address');
  await visible(chooser);
  const target = await marker.getAttribute('aria-label');
  if (repeat) await chooser.selectOption({label: target});
  else await marker.click();
  await page.waitForFunction(label => Array.from(document.querySelectorAll('[data-testid="om-insertion-gap"]'))
    .some(b=>b.getAttribute('aria-label')===label && b.getAttribute('aria-pressed')==='true'),target);
  assert.equal(await chooser.locator('option:checked').textContent(),target);
  assert(await chooser.evaluate(el => el.getBoundingClientRect().right <= el.closest('.om-placement-dock').getBoundingClientRect().right + 1));
  await visible(id(page,'om-placement-apply'));
  await page.getByText('Keep existing stop order', {exact:true}).click();
  assert.match(await read(draft), /Sophie Taylor/);
  assert.equal(await size(), initial, 'not committed before Apply');
  await id(page,'om-placement-apply').click();
  await draft.waitFor({state:'detached'});
  await visible(id(page,'recent-actions').getByText(/1 Order added to Sophie Taylor/i).first());
  assert.equal(await size(), initial - 1);
  assert.equal(await assign.count(), 0);
  await page.reload({waitUntil:'domcontentloaded'});
  await openQueue(page);
  await listSheet(page);
  const row = rows(page).filter({has:id(page,'order-line-' + sample)});
  await visible(row);
  assert.equal(await row.count(), 1);
  const stop = (await row.getAttribute('data-testid')).slice('stop-row-'.length);
  assert.equal(await assign.count(), 0);
  await row.locator('button[title^="Show "]').first().click();
  await view(page, 'map').click();
  const pin = page.locator('[data-testid="map-stop"][data-stop-id="' + stop + '"]');
  const card = id(page,'om-stop-order-' + sample);
  await visible(pin);
  if (!(await card.isVisible())) await pin.click();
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
  await view(page,'map').click();
  await id(page,'om-map-reorder').click();
  const source = repeat ? 4 : 5;
  const pin = n => page.locator('[data-testid="reorder-pin"][data-stop-id="48214-s' + n + '"]');
  await pin(source).click();
  await pin(2).click();
  await id(page,'reorder-move-before').click();
  assert((await read(id(page,'reorder-sequence-line'))).includes(source + ' → 2'));
  assert.equal((await read(pin(source))), String(source));
  await id(page,'reorder-simulate').click();
  const notes = new Set();
  for (const choice of ['original','proposed','compare']) {
    const button = id(page,'route-change-view-' + choice);
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    notes.add(await read(id(page,'route-change-view-note')));
  }
  assert.equal(notes.size, 3);
  await id(page,'route-change-back').click();
  await id(page,'reorder-discard').click();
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
    if (!(await editor.isVisible())) await jack.click();
    await editor.click();
    await visible(id(page,'roster-shifts-count'));
  }
  await edit();
  const original = await count();
  const adjust = async () => {
    await id(page,'roster-shifts-select-all').click();
    const full = await count();
    assert(full > original);
    const saturday = page.getByRole('checkbox',{name:'All Days for NSW SAT'});
    await saturday.press('Space');
    assert.equal(await count(),full-1);
    const affected = await pending().count();
    assert(affected > 0);
    for (let i=0; i<affected; ++i) await pending().first().click();
    assert.equal(await pending().count(),0);
    assert.equal(await count(),full - 1 - affected);
    return count();
  };
  const expected = await adjust();
  await id(page,'roster-shifts-cancel').click();
  await id(page,'unsaved-discard').click();
  await edit();
  assert.equal(await count(),original);
  assert.equal(await adjust(),expected);
  await id(page,'roster-shifts-save').click();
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
  await id(page,'rp-rules-edit').click();
  const rules = id(page,'rp-rules-form').locator('input[type=checkbox]');
  assert.equal(await rules.count(), 3);
  const rule = rules.nth(repeat ? 2 : 0);
  const checked = await rule.isChecked();
  await rule.press('Space');
  assert.notEqual(await rule.isChecked(),checked);
  assert(await id(page,'rp-shift-apply').isEnabled());
  const key = await open.getAttribute('data-testid');
  await id(page,'rp-shift-cancel').click();
  await id(page,key).click();
  assert.equal(await read(id(page,'rp-rules-summary')),before);
  assert.equal(await read(id(page,'rp-times')),timeline);
  const swatches = id(page,'rp-map-colour').getByRole('radio');
  assert.equal(await swatches.count(),6);
  const colour = swatches.nth(repeat ? 4 : 1);
  await colour.click();
  assert.equal(await colour.getAttribute('aria-checked'),'true');
  return timeline.slice(0,140) + '; rules restored; preview ' + await colour.getAttribute('aria-label');
}
async function proof({page,go,repeat}) {
  const order = 'S0170017';
  await go(rm + 'order-status/');
  await id(page,'os-stage-delivered').click();
  await id(page,'os-row-' + order).click();
  assert.equal(await id(page,'os-pod').getAttribute('data-pod'),'on-file');
  assert.equal(await id(page,'os-edit-order').count(),0);
  await id(page,'os-quick-report').click();
  const items = page.locator('[data-testid^="re-sku-"]:enabled');
  await visible(items.first());
  const item = repeat ? items.last() : items.first();
  const sku = await read(item.locator('.sku-id'));
  await item.click();
  assert(await id(page,'re-add').isDisabled(), 'missing comment blocks entry');
  assert.equal(await id(page,'re-entry-0').count(),0);
  const note = repeat ? 'Sample repeat: item absent' : 'Sample only: one item missing';
  await id(page,'re-form').locator('textarea').fill(note);
  await id(page,'re-add').click();
  const entry = await read(id(page,'re-entry-0'));
  assert(entry.includes(sku));
  assert.match(entry,/missing\s*×\s*1/i);
  await id(page,'re-submit').click();
  assert((await read(id(page,'re-confirm-body'))).includes(sku));
  await id(page,'re-confirm').click();
  const receipt = await read(id(page,'re-readback'));
  assert(receipt.includes(note) && receipt.includes(sku));
  await id(page,'re-done').click();
  await visible(id(page,'os-exceptions'));
  await page.reload({waitUntil:'domcontentloaded'});
  const recorded = await read(id(page,'os-exceptions'));
  assert(recorded.includes(note) && recorded.includes(sku));
  const run = await read(id(page,'os-open-runsheet'));
  await id(page,'os-open-runsheet').click();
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
  await id(page,'insight-week-prev').click();
  await page.waitForFunction(old => !!document.querySelector('[data-testid="insight-week-home"]') && document.querySelector('[data-testid="insight-week"]')?.innerText !== old,range);
  assert.notEqual(await read(week),selected);
  await id(page,'insight-week-next').click();
  await page.waitForFunction(old => document.querySelector('[data-testid="insight-week"]')?.innerText === old,range);
  assert.equal(await read(week),selected);
  const key = repeat ? 'distanceDriven' : 'hoursWorked';
  const card = id(page,'insight-card-' + key);
  await card.hover();
  const def = await read(id(page,'insight-help-' + key).locator('.ch-def'));
  assert.match(def,/planned/i);
  await card.click();
  // Both metrics must prove the same view, not merely retain their old headline.
  const headline = await read(card);
  const distance = key === 'distanceDriven';
  const unit = distance ? 'km' : 'hr';
  const value = id(page, 'insight-card-value-' + key);
  assert.equal(await read(value),'By driver');
  const chart = id(page, distance?'driver-distance-chart':'driver-hours-chart');
  await visible(chart);
  const bars = chart.locator('g[data-driver]');
  const table = id(page,'insight-driver-table');
  const days = table.locator('[data-testid^="insight-row-"]');
  assert.equal(await id(page,'insight-row-all').count(),0);
  assert((await bars.count()) > 1);
  assert((await table.locator('[data-cell]').count()) > 0);
  const first = bars.first();
  const uid = await first.getAttribute('data-driver');
  assert.match(await first.getAttribute('aria-label'),distance?/ km/:/ hr/);
  await first.press('Enter');
  // URL changes before the controlled search field and the daily rows render.
  // Wait for all three to agree on the driver, not just a navigation event.
  await page.waitForFunction(uid => {
    const q = new URLSearchParams(location.search).get('dq');
    const rows = document.querySelectorAll('[data-testid="insight-driver-table"] [data-testid^="insight-row-"]');
    return !!q && document.querySelector('[data-testid="insight-driver-search"]')?.value === q &&
      rows.length === 1 && rows[0].dataset.testid === 'insight-row-'+uid;
  },uid);
  await visible(id(page, 'insight-row-' + uid));
  const picked = await id(page,'insight-driver-search').inputValue();
  assert(picked && (await first.getAttribute('aria-label')).includes(picked));
  assert.equal(await days.count(),1);
  const download = async key => {
    const [file] = await Promise.all([page.waitForEvent('download'),id(page,'insight-export-'+key).click()]);
    const chunks=[];
    for await (const data of await file.createReadStream()) chunks.push(data);
    await file.delete();
    return Buffer.concat(chunks).toString('utf8');
  };
  const csv = await download('table');
  assert(!csv.includes('All drivers'));
  const recordsCSV = csv.trim().split(/\r?\n/).slice(1).filter(s=>s && !s.startsWith('#'));
  assert.equal(recordsCSV.length,1);
  assert(recordsCSV[0].includes(picked) && recordsCSV[0].endsWith(','+unit));
  const svg = await download('chart');
  assert(svg.includes(distance?'Distance driven by driver':'Hours worked by driver'));
  assert(svg.includes('data-driver="'+uid+'"') && !svg.includes('data-week='));
  await first.press('Enter');
  await page.waitForFunction(count => !new URLSearchParams(location.search).get('dq') &&
    document.querySelector('[data-testid="insight-driver-search"]')?.value === '' &&
    document.querySelectorAll('[data-testid="insight-driver-table"] [data-testid^="insight-row-"]').length === count,
    await bars.count());
  assert.equal(await id(page,'insight-row-all').count(),0);
  await days.nth(1).waitFor({state:'attached'});
  assert.equal(await days.count(),await bars.count());
  await visible(id(page,'insight-weekly-chart'));
  await id(page,'insight-weekly-view-table').click();
  const records = id(page,'insight-weekly-table');
  const drivers = records.locator('tbody tr');
  await visible(drivers.first());
  const total = await drivers.count();
  const chosen = repeat ? drivers.last() : drivers.first();
  const name = await read(chosen.locator('td').first());
  assert.equal(await chosen.locator('td').count(),6);
  if (repeat) {
    const filter = id(page,'insight-weekly-search');
    await filter.fill('Nonexistentdriver');
    await page.waitForFunction(() => !document.querySelector('[data-testid="insight-weekly-table"] tbody tr td:nth-child(2)'));
    assert.equal(await read(card), headline);
    await filter.fill('');
    await page.waitForFunction(n=>document.querySelectorAll('[data-testid="insight-weekly-table"] tbody tr').length === n,total);
    console.log('Edge: cleared empty driver search restores all rows and retains the by-driver card');
  }
  await id(page,'insight-weekly-search').fill(name);
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="insight-weekly-table"] tbody tr').length === 1);
  assert(total > 1);
  assert((await read(drivers.first())).includes(name));
  assert.equal(await read(card),headline);
  return selected + '; ' + headline.slice(0,90) + '; hover definition, chart and record search ' + total + ' -> 1';
}

// The middle round is the existing bilingual tour suite. These independent
// practice passes measure software outcomes, never participant learnability.
const tasks = [startDay,assignment,reorder,availability,shift,proof,metric];
export async function practice(browser, base, options, repeat) {
  const local = ['localhost','127.0.0.1','[::1]'].includes(base.hostname);
  const published = [
    'https://melissa-frontend-holieninnovation.github.io',
    'https://melissacc213.github.io',
  ].includes(base.origin) && base.pathname === '/senditgo-carrier-demo/';
  assert(local || published, 'Sample data only: not a Carrier Demo URL');
  const failures = [];
  for (const [index, task] of tasks.entries()) {
    const label = 'Practice ' + (index+5) + ' ' + (repeat ? 'repeat' : 'first');
    const context = await browser.newContext({...options, viewport:{width:1680,height:900},serviceWorkers:'block'});
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const writes = [];
    // A sample save must stay inside the disposable browser.
    await context.route('**/*', route => {
      const req = route.request();
      const origin = new URL(req.url()).origin;
      if (!['GET','HEAD','OPTIONS'].includes(req.method())) {
        if (origin === base.origin) writes.push(req.method());
        return route.abort();
      }
      return route.continue();
    });
    try {
      const go = async path => {
        const response = await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});
        assert.equal(response?.status(),200);
        assert.equal(new URL(page.url()).origin, base.origin);
      };
      const result = await task({page,go,repeat,sample:repeat ? 'S0170062' : 'S0170061'});
      assert.equal(await page.locator('[data-senditgo-tour-root]').count(),0);
      assert.deepEqual(writes,[]);
      console.log(label + ' PASS ' + result);
    } catch (error) {
      console.error(label + ' FAIL ' + String(error.stack).replace(/https?:[^ ]+/g,'[url]').slice(0,1300));
      failures.push(label);
    } finally {
      await context.close();
    }
  }
  return failures;
}
