// Run against an isolated browser context. Role configuration is local demo data.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const [base, engine = 'chromium'] = process.argv.slice(2);
assert(base?.endsWith('/'), 'Pass the prepared demo URL with a trailing slash.');
const engines = { chrome: chromium, chromium, firefox, webkit };
assert(Object.hasOwn(engines, engine), 'Choose chrome, chromium, firefox or webkit.');
const browser = await engines[engine].launch(engine === 'chrome' ? { channel: 'chrome' } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
page.setDefaultTimeout(10000);
const test = (id) => page.getByTestId(id);
const next = () => test('wizard-next').click();
const name = (value) => test('role-name').locator('input').fill(value);
const choose = (value) => test('template-cards').locator('label').filter({ has: page.locator('input[value="' + value + '"]') }).click();
const roles = new URL('permissions/roles/', base).href;
const sourceName = 'Morning dispatch review';
const copyName = 'Morning dispatch relief';

async function openRoles() {
  await page.goto(roles, { waitUntil: 'domcontentloaded' });
  await test('create-role-open').waitFor();
}
async function start() {
  await test('create-role-open').click();
  await test('template-cards').waitFor();
}
async function sourceFacts() {
  await test('role-detail').waitFor();
  return test('role-facts').innerText();
}
async function selectExisting(role) {
  await test('copy-source').click();
  await page.locator('.ant-select-item-option').filter({ hasText: role }).first().click();
}
try {
  await openRoles();
  assert.match(await sourceFacts(), /91 of 91 permissions/);
  await test('role-header-menu').click();
  await page.getByText(/^Save As Template$/i).waitFor();
  assert.equal(await page.getByText('Delete Role', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Turn Role Off', { exact: true }).count(), 0);
  await page.keyboard.press('Escape');
  await start();
  const templates = [
    ['admin-owner-director', 12], ['operations-manager', 10],
    ['logistics-team-leader', 7], ['logistics-team-member', 3],
    ['customer-service-team-leader', 3], ['customer-service-team-member', 2],
  ];
  for (const [id, count] of templates) {
    await choose(id);
    const card = test('template-cards').locator('label').filter({ has: page.locator('input[value="' + id + '"]') });
    assert.match(await card.innerText(), new RegExp('\\b' + count + ' starting permissions'));
  }
  await choose('blank');
  await name('Blank role example');
  await next();
  assert.equal(await test('wizard-next').isEnabled(), false, 'empty role cannot be created');
  await test('wizard-back').click();
  await choose('logistics-team-member');
  await name(sourceName);
  await test('customise-permissions').click();
  await next();
  assert.match(await test('wizard-count').innerText(), /^3 of /);
  const module = test('module-co');
  const company = module.getByRole('checkbox', { name: 'Select all in Company', exact: true });
  await company.locator('..').click();
  assert.equal(await module.locator('li input:not(:checked)').count(), 0);
  await company.locator('..').click();
  assert.match(await test('wizard-count').innerText(), /^3 of /);
  const assign = test('role-option-ord_mgt_use_ord').locator('input');
  assert.equal(await assign.isChecked(), false);
  await test('role-option-ord_mgt_use_ord').click();
  assert.match(await test('wizard-count').innerText(), /^4 of /);
  await next();
  assert.match(await test('create-role-wizard').innerText(), /Manage fleet and warehouse access in Users/);
  await next();
  assert.match(await sourceFacts(), /0 people in this fleet · 4 of /);
  await test('role-header-menu').click();
  await page.getByText(/^Save As Template$/i).click();
  await test('template-name').locator('input').fill('Morning dispatch template');
  await test('save-template-confirm').click();
  await start();
  assert.match(await test('template-cards').innerText(), /Morning dispatch template/);
  await choose('copy');
  await selectExisting(sourceName);
  await name(copyName);
  await next();
  assert.match(await test('wizard-count').innerText(), /^4 of /);
  await test('module-co').getByRole('checkbox', { name: 'Select all in Company', exact: true }).locator('..').click();
  await next();
  await next();
  assert.match(await sourceFacts(), /14 of /);
  await start();
  await choose('existing');
  await selectExisting(copyName);
  await next();
  await test('wizard-people').locator('label').first().click();
  await next();
  assert.match(await sourceFacts(), /1 person in this fleet · 14 of /);
  await page.locator('[data-testid^="role-row-"]').filter({ hasText: sourceName }).first().click();
  await test('role-detail').getByText(sourceName, {exact: true}).waitFor();
  assert.match(await sourceFacts(), /0 people in this fleet · 4 of /, 'copy and assignment leave original unchanged');
  await openRoles();
  await start();
  const saved = test('template-cards').locator('label').filter({ hasText: 'Morning dispatch template' });
  assert.match(await saved.innerText(), /4 starting permissions/);
  await saved.click();
  await test('customise-permissions').click();
  await next();
  assert.match(await test('wizard-count').innerText(), /^4 of /, 'saved template survives reload with its own permissions');
  console.log(engine + ' PASS · six templates, blank safeguard, module and individual toggles, saved template, independent copy, assignment and saved-template persistence');
} finally {
  await browser.close();
}
