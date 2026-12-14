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
    /^sg-v3-proto:(operations|regions|shifts|leaves|trays|unconfirmed):/.test(key))));
}

async function openTour(page, tour, first = 1) {
  const link = new URL(tourUrl(tour));
  if (first > 1) link.searchParams.set('step', String(first));
  const response = await page.goto(link.href, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200, tour.id + ' entry');
  return page.locator(`${rootSelector}[data-tour="${tour.id}"]`);
}

async function walk(tour) {
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const writes = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin === base.origin && !['GET', 'HEAD', 'OPTIONS'].includes(request.method())) writes.push(request.method() + ' ' + url.pathname);
    });
    const root = await openTour(page, tour);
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
      assert.equal(await main.getAttribute('aria-label'), `Tour step ${number} of ${tour.steps.length}`);
      assert.equal(await main.locator('.sgt-tip__text').innerText(), prompt.text.replaceAll('**', ''), tour.id + ' visible copy at ' + number);
      const route = new URL(page.url()).pathname.slice(base.pathname.length).replace(/\/$/, '');
      assert.equal('/' + route, step.route);
      await target.waitFor();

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

      const action = step.advanceOn === 'click' ? target : main.locator('[data-sgt="next"]');
      // A ringed checkbox row hands the focus to its checkbox, which Space toggles (Enter does not).
      assert.equal(await action.evaluate((element) => element === document.activeElement || element.contains(document.activeElement)), true, tour.id + ' keyboard focus at step ' + number);
      const box = await page.evaluate(() => document.activeElement.matches('input[type="checkbox"], input[type="radio"]'));
      await page.keyboard.press(box ? 'Space' : 'Enter');
    }
    await root.locator('.sgt-card--end').waitFor();
    assert.equal(await root.getByRole('heading').innerText(), tour.end.title);
    assert.deepEqual(await operationalData(page), before, tour.id + ' changed operational data');
    assert.deepEqual(writes, [], tour.id + ' sent a write request');
    if (tour.id === 'order-management') assert(factsSeen, 'OM must demonstrate inspection without selecting an order for dispatch');
    await root.getByRole('button', { name: 'Start again' }).click();
    await root.locator('.sgt-tip--main:visible').waitFor();
    await page.keyboard.press('Escape');
    await root.waitFor({ state: 'detached' });
    console.log(`${tour.id}: ${tour.steps.length} steps, end, restart and keyboard exit`);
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
async function checkInsightLanguage() {
  const tour = tours.find((entry) => entry.id === 'insight');
  const index = tour.steps.findIndex((step) => step.prompts[0].target === 'insight-driver-search');
  assert(index > 0, 'The Insight tour teaches the drivers search');
  const number = index + 1;
  const page = await browser.newPage(options);
  page.setDefaultTimeout(20_000);
  try {
    const link = new URL('insight/', base);
    link.searchParams.set('metric', 'hoursWorked');
    link.searchParams.set('tour', 'insight');
    link.searchParams.set('step', String(number));
    await page.goto(link.href, { waitUntil: 'domcontentloaded' });
    const root = page.locator(`${rootSelector}[data-tour="insight"]`);
    const at = (state) => page.locator(`${rootSelector}[data-tour="insight"][data-step="${number}"][data-state="${state}"]`);
    await at('step').waitFor();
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
    assert.equal(params.get('metric'), 'hoursWorked');
    assert.equal(params.get('dq'), 'Dale');
    assert.equal(await page.getByTestId('insight-driver-search').inputValue(), 'Dale');
    assert.equal(await page.getByTestId('insight-card-hoursWorked').getAttribute('aria-pressed'), 'true');
    console.log('insight: language change in Profile keeps the step, the metric and the drivers search, in Chinese');
    // GPS Route Coverage (Routing Plan's first card) has no drivers search: the step's control is gone.
    await page.getByTestId('insight-tab-routing').click();
    await at('lost').waitFor({ timeout: 10_000 });
    assert.match(await root.locator('.sgt-card--lost').innerText(), /找不到「搜尋司機姓名」/);
    // Back on a tab with the drivers search (the visitor scrolls to it): the step comes back.
    await page.getByTestId('insight-tab-delivery').click();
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
    const history = await page.getByTestId('recent-actions').allTextContents();
    const driver = dock.locator('select');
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
    assert.deepEqual(await page.getByTestId('recent-actions').allTextContents(), history);
    assert.deepEqual(await operationalData(page), before, 'Assign then Cancel must not write operations');
    console.log('OM: live assignment draft, guide pause, cancellation and resume');
  } finally {
    await page.close();
  }
}

try {
  await checkPlacementDraft();
  for (const tour of tours) await walk(tour);
  await checkInsightLanguage();
  await checkRosterEditorOpenedEarly();
  await checkReviewBranches();
  await checkMapGuide();
} finally {
  await browser.close();
}
