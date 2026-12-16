// Carrier-only smoke tests. Use real order links and a fresh browser context.
// The scan-decline check needs the same working map as checkOMHandover.
import assert from 'node:assert/strict';

async function verifyEdits(page, base) {
  const id = key => page.getByTestId(key);
  const details = id('order-delivery-details');
  const mobile = page.locator('input[data-testid="order-edit-mobile"], [data-testid="order-edit-mobile"] input');
  const field = label => details.locator('dt').filter({hasText:label}).locator('xpath=following-sibling::dd[1]').innerText();
  const enter = async order => {
    const url = new URL('run-management/order-status/' + order + '/', base);
    assert.equal((await page.goto(url.href, {waitUntil:'domcontentloaded'}))?.status(), 200, order);
    await details.waitFor();
    assert.equal(new URL(page.url()).pathname.replace(/\/$/,''), url.pathname.slice(0,-1));
  };
  const evidence = async order => {
    await enter(order);
    const proof = id('os-pod');
    assert.equal(await proof.getAttribute('data-pod'), 'on-file', order);
    assert.match(await proof.innerText(), /Signed by/i);
    assert.equal(await id('os-edit-order').count(), 0, order+' must remain read-only');
    if (order === 'S0170017' || order === 'S0170044') {
      assert.equal(await id('os-proof-signature').locator('img').count(),1);
      assert.equal(await id('os-proof-photos').locator('img').count(),order==='S0170044'?2:1);
      for (const button of await proof.locator('button:has(img)').all()) {
        const img=button.locator('img');
        await img.evaluate(el=>el.decode());
        await button.press('Enter');
        const viewer=page.getByRole('dialog');
        const full=viewer.locator('img');
        await full.evaluate(el=>el.decode());
        assert.equal(await full.getAttribute('src'),await img.getAttribute('src'));
        await page.waitForFunction(()=>document.activeElement?.closest('[role="dialog"]')!==null);
        await page.keyboard.press('Escape');
        await viewer.waitFor({state:'hidden'});
      }
    }
    if (order === 'S0170044') {
      await id('os-exceptions').waitFor();
      assert.equal(await id('os-quick-report').count(), 0, 'already reported quantity');
    }
    return {proof:await proof.innerText(), details:await details.innerText(),
      items:await id('os-items').innerText(), reports:await id('os-exceptions').allInnerTexts()};
  };
  const recorded = await evidence('S0170005');
  assert.match(recorded.proof,/1 recorded.*0 available/);
  assert.equal(await id('os-pod').locator('img').count(), 0);
  const signed = await evidence('S0170017');
  const exception = await evidence('S0170044');

  // Liam's next stop is locked. His later single-order stop is editable.
  await enter('S0170019');
  assert(await id('os-edit-order').isDisabled(), 'cannot edit protected stop');
  assert.match(await id('os-edit-restriction').innerText(), /next stop|protected/i);
  await enter('S0170022');
  const original = await details.innerText();
  const items = await id('os-items').innerText();
  await id('os-edit-order').click();
  assert.equal(await id('order-edit-items-S0170022').count(), 0, 'collected items locked');
  assert.equal(await page.locator('[data-testid^="order-edit-qty-"]').count(), 0);
  await mobile.fill('041');
  await id('os-edit-save').click();
  assert.match(await id('os-edit-error').innerText(), /phone number/i);
  assert.equal(await mobile.inputValue(), '041', 'keep unsaved input after validation');
  await id('os-edit-cancel').click();
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await details.innerText(), original, 'invalid change or Cancel mutated order');

  const recipient = await field(/^Recipient$/);
  const address = await field(/^Address$/);
  const digits = value => value.replace(/\D/g,'').replace(/^(61|0)/,'');
  const nextPhone = '0491570006'; // Australian example number from the demo
  assert.notEqual(digits(await field(/^Mobile$/)), digits(nextPhone));
  await id('os-edit-order').click();
  await mobile.fill(nextPhone);
  await id('os-edit-save').click();
  await id('os-edit-order').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(digits(await field(/^Mobile$/)), digits(nextPhone), 'phone after reload');
  assert.equal(await field(/^Recipient$/), recipient);
  assert.equal(await field(/^Address$/), address);
  assert.equal(await id('os-items').innerText(), items);
  assert.equal(await id('os-pod').getAttribute('data-pod'), 'none');

  // A shared stop cannot be moved by editing one order's address.
  await enter('S0170020');
  await id('os-edit-order').click();
  const sharedAddress = id('order-edit-address');
  await sharedAddress.locator('.tf-read').waitFor();
  assert.equal(await sharedAddress.locator('input').count(), 0);
  assert.match(await details.innerText(), /multiple orders/i);
  assert(await mobile.isEditable(), 'shared address lock must not block eligible contact changes');
  await id('os-edit-cancel').click();

  // Exercise a real existing SKU without confirming a change to the run.
  await enter('S0170024');
  const before = await id('os-items').innerText();
  await id('os-edit-order').click();
  const line = id('order-edit-items-S0170024').locator('[data-testid^="order-edit-qty-"]').first();
  const quantity = line.locator('input');
  const start = Number(await quantity.inputValue());
  assert(start > 1, 'expected a reducible sample quantity');
  await line.getByRole('button', {name:/^Less /}).click();
  await page.waitForFunction(({selector,value})=>{
    const input=document.querySelector(selector);
    return input && Number(input.value)===value;
  },{selector:'[data-testid="order-edit-items-S0170024"] [data-testid^="order-edit-qty-"] input',value:start-1},{timeout:2500});
  assert.equal(Number(await quantity.inputValue()), start-1);
  assert(await id('os-edit-save').isEnabled());
  await id('os-edit-cancel').click();
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await id('os-items').innerText(), before, 'cancel must preserve item quantities');
  await id('os-edit-order').click();
  assert.equal(Number(await quantity.inputValue()), start);
  await line.getByRole('button', {name:/^Less /}).click();
  await id('os-edit-save').click();
  await id('os-edit-order').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await id('os-edit-order').click();
  assert.equal(Number(await quantity.inputValue()), start-1, 'saved quantity must survive reload');
  await id('os-edit-cancel').click();
  assert.deepEqual(await evidence('S0170005'), recorded);
  assert.deepEqual(await evidence('S0170017'), signed);
  assert.deepEqual(await evidence('S0170044'), exception);
  console.log('Carrier edits PASS: protected and shared stops, invalid phone, cancel, phone persistence, collected items, quantity reduction, POD and exception');
}

async function declineScan(page, base) {
  const id = key => page.getByTestId(key);
  const operations = () => page.evaluate(() => Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => /^(?:sg-v3-proto|sg-public-au-v1):(operations|trays|unconfirmed):/.test(key))));
  const openSource = async () => {
    await id('om-view-toggle').locator('button[data-value="list"]').click();
    const list = id('stop-list-plan-48214');
    if (!await list.isVisible()) await id('om-overview-plan-48214').click();
    const row = list.locator('[data-testid^="stop-row-"]').filter({has:id('order-line-S0170025')});
    await row.waitFor();
    assert.equal(await row.count(), 1, 'one original stop with scanned order');
    return row;
  };
  await page.goto(new URL('run-management/order-management/',base).href, {waitUntil:'domcontentloaded'});
  const row = await openSource();
  const originalStop = await row.getAttribute('data-testid');
  const before = await operations();
  await row.getByRole('button',{name:/^Change Driver$/i}).first().click();
  const receiving = id('om-receiving-run');
  const target = receiving.locator('option').filter({hasText:/Liam Wilson.*48213.*On route/i});
  await receiving.selectOption({value:await target.getAttribute('value')});
  await id('om-scan-review').waitFor();
  await id('om-stop-position').selectOption({index:1});
  assert(await id('om-placement-apply').isDisabled(), 'no automatic scan override');
  await id('om-keep-scanned').click();
  await id('om-placement-bar').waitFor({state:'hidden'});
  assert.deepEqual(await operations(),before, 'declining override must leave the original assignment intact');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await (await openSource()).getAttribute('data-testid'),originalStop);
  console.log('Carrier edits PASS: declined override without first accepting, original order and stop retained after reload');
}

export async function checkEdits(browser, base, options) {
  for (const verify of [verifyEdits, declineScan]) {
    const context = await browser.newContext({...options,viewport:{width:1680,height:950}});
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(18000);
      await verify(page, base);
    } finally {await context.close();}
  }
}
