import assert from 'node:assert/strict';

export async function checkExpressMove(browser,base,options) {
  const page=await browser.newPage(options);
  const id=key=>page.getByTestId(key);
  const owner=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.S0170024?.runSheetId);
  page.setDefaultTimeout(7000);
  try {
    const url=new URL('run-management/express-dispatch/',base);
    await page.goto(url.href);
    await id('ed-from-check-drv-04').click();
    for (const n of [26,27,28,30]) await id('ed-order-check-S01700'+n).click();
    await id('ed-to-check-drv-05').click();
    await id('ed-map-drv-05').click();
    const shift=id('ed-shift-drv-05').locator('[data-state=ready]').getByTestId('target-shift-select');
    await shift.waitFor();
    assert(await id('ed-move').isDisabled());
    await shift.getByRole('combobox').press('ArrowDown');
    await page.locator('.ant-select-dropdown:visible .ant-select-item-option:not(.ant-select-item-option-disabled)').filter({hasText:'NSW PM'}).first().click();
    assert.equal(await id('ed-summary').count(),0);
    assert(await id('ed-order-check-S0170024').locator('input').isChecked());
    assert.equal(await page.locator('[data-testid^="ed-order-check-"] input:checked').count(),1);
    assert.equal(await id('ed-board').getAttribute('data-step'),'pick');
    assert([undefined,48214].includes(await owner()));
    await id('ed-move').click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.S0170024?.runSheetId!==48214 &&
      !!JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.S0170024?.runSheetId);
    await page.reload();
    await id('ed-board').waitFor();
    const world=await page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')));
    assert.equal(world.runSheets[await owner()].driverUid,'drv-05');
    for (const n of [25,26,27,28,29,30]) assert.equal(world.orders['S01700'+n].runSheetId,48214);
  } finally { await page.close(); }
}

// Use the actual active run, never switch data sets mid-transfer.
export async function checkScannedMove(browser,base,options,zh=false,active=true) {
  const page=await browser.newPage(options);
  const id=key=>page.getByTestId(key);
  const key='sg-public-au-v1:operations:v1'+(active?':approach-2':'');
  const stored=()=>page.evaluate(key=>localStorage.getItem(key),key);
  page.setDefaultTimeout(9000);
  try {
    await page.goto(new URL('run-management/express-dispatch/?'+(active?'run=48213&':'')+'lang='+(zh?'zh-TW':'en'),base).href);
    await id('ed-from-check-drv-04').click();
    const handover=id('ed-handover-S0170025');
    await handover.waitFor();
    assert.equal(await id('ed-handover-S0170029').count(),0);
    assert.equal(await id('ed-order-check-S0170025').count(),0);
    const before=await stored();
    await handover.click();
    const sheet=id('stop-list-plan-48214');
    const row=sheet.locator('[data-testid^="stop-row-"]').filter({has:id('order-line-S0170025')});
    const dock=id('om-placement-bar');
    const select=async()=>{
      await row.getByRole('button',{name:/^(Change Driver|改派司機|更換司機)$/i}).click();
      await id('om-receiving-run').selectOption('plan-48213');
      await id('om-stop-position').selectOption({index:1});
      await id('om-scan-review').waitFor();
      assert(await id('om-placement-apply').isDisabled());
    };
    await select();
    await id('om-keep-scanned').click();
    await dock.waitFor({state:'hidden'});
    assert.equal(await stored(),before);
    if (!await sheet.isVisible()) {
      await id('om-view-toggle').locator('button[data-value="list"]').click();
      if (!await sheet.isVisible()) await id('om-overview-plan-48214').click();
    }
    await select();
    const replan=dock.getByTestId('route-tile-replan');
    await replan.click();
    assert.equal(await replan.getAttribute('aria-checked'),'true');
    assert(await id('om-placement-apply').isDisabled());
    assert(await id('om-stage').isDisabled());
    assert.equal(await stored(),before);
    await id('om-override-scan').click();
    assert.equal(await replan.getAttribute('aria-checked'),'true');
    assert.equal(await stored(),before);
    await id('om-placement-apply').click();
    await dock.waitFor({state:'hidden'});
    await page.reload();
    await id('om-board').waitFor();
    const data=JSON.parse(await stored()),order=data.orders.S0170025;
    assert.equal(order.runSheetId,48213);
    assert.equal(data.orders.S0170024.runSheetId,48214);
    assert.equal(data.orders.S0170029.runSheetId,48214);
    assert.equal(order.history.filter(e=>e.event==='warehouse-scan'&&e.runSheetId===48214).length,1);
    assert(!data.runSheets[48214].stops.some(s=>s.orderIds.includes(order.id)));
    const run=data.runSheets[48213];
    const pickup=run.stops.findIndex(s=>s.id.includes('-collect-'));
    const delivery=run.stops.findIndex(s=>!s.id.includes('-collect-')&&s.orderIds.includes(order.id));
    const locked=run.stops.findIndex(s=>s.id===(active?'48213-s2':'48213-s3'));
    assert(locked>0 && pickup>locked && delivery>pickup);
    assert(run.stops[pickup].orderIds.includes(order.id));
    assert(!run.stops[pickup].actualArrival);
    assert.notEqual(run.appAck,'synced');
  } finally { await page.close(); }
}
