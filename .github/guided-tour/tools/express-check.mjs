import assert from 'node:assert/strict';

export async function checkExpressMove(browser,base,options) {
  const page=await browser.newPage(options);
  const id=key=>page.getByTestId(key);
  const owner=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.S0170024?.runSheetId);
  page.setDefaultTimeout(7000);
  try {
    const url=new URL('run-management/order-management/?view=list',base);
    await page.goto(url.href);
    const open = id('om-change-driver');
    await open.focus();
    await open.press('Enter');
    await id('om-source-run').waitFor();
    await page.waitForFunction(()=>document.activeElement?.closest('[role="dialog"]')!==null);
    await page.keyboard.press('Escape');
    await id('om-source-run').waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.dataset.testid==='om-change-driver');
    await open.click();
    await id('om-split-orders').click();
    await id('ed-from-check-drv-04').click();
    assert.equal(await page.locator('[data-testid^="ed-order-check-"] input:checked').count(),0);
    await id('ed-order-check-S0170024').click();
    await id('ed-to-check-drv-05').click();
    assert.equal(await id('ed-map-drv-05').count(),0);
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
    await id('om-board').waitFor();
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
    await id('om-split-orders').click();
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

// Exercise both sides of a moving transfer against the native saved world.
export async function checkMovingRuns(browser,base,options,again) {
  const page=await browser.newPage(options);
  const id=key=>page.getByTestId(key);
  const owner=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.S0170022?.runSheetId);
  page.setDefaultTimeout(9000);
  try {
    await page.goto(new URL('run-management/order-management/?lang=en',base).href);
    const view=again?'map':'list';
    await id('om-view-toggle').locator('button[data-value="'+view+'"]').click();
    await id('om-change-driver').click();
    await id('om-source-run').selectOption('plan-48213');
    for(const n of [17,19])assert(await id('replan-S01700'+n).locator('input').isDisabled());
    await id('replan-S0170022').click();
    const to=id('om-receiving-run');
    assert.equal(await to.locator('option[value="plan-48213"]').count(),0);
    await to.selectOption('plan-48211');
    const gap=id('om-stop-position');
    assert.equal(await gap.locator('option:not(:disabled)').count(),1);
    await gap.selectOption({index:1});
    assert(await id('om-placement-apply').isDisabled());
    assert(await id('om-stage').isDisabled());
    await id(again?'om-rescan':'om-override-scan').check();
    await id('route-tile-replan').click();
    await id('om-stage').click();
    await id('om-handover-policy').waitFor();
    assert([undefined,48213].includes(await owner()));
    await page.reload();
    const policy=(again?'Scan again':'No new scan required')+' · Handover pending';
    assert.equal(await id('om-handover-policy').innerText(),policy);
    await id('om-assign-selected').click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.S0170022?.runSheetId===48211);
    await page.reload();
    assert.equal(await id('om-handover-policy').innerText(),policy);
    const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')));
    assert.equal(data.orders.S0170022.runSheetId,48211);
    for(const [key,run] of [['S0170019',48213],['S0170007',48211],['S0170021',48213]])assert.equal(data.orders[key].runSheetId,run);
    console.log('Replan Orders',view,policy);
  } finally {await page.close()}
}

export async function checkOnRouteSplit(browser,base,options,fromActive) {
  const page=await browser.newPage(options);
  const id=key=>page.getByTestId(key);
  const order=fromActive?'S0170022':'S0170024';
  page.setDefaultTimeout(10000);
  try {
    await page.goto(new URL('run-management/order-management/?lang=en',base).href,{waitUntil:'domcontentloaded'});
    await id('om-view-toggle').locator('button[data-value="'+(fromActive?'map':'list')+'"]').click();
    await id('om-change-driver').click();
    if(fromActive){
      await id('om-source-run').selectOption('plan-48213');
      await id('replan-'+order).click();
    }
    await id('om-split-orders').click();
    if(fromActive){
      assert(await id('ed-order-check-'+order).locator('input').isChecked());
      assert(await id('ed-kept-S0170019').isVisible());
      await id('ed-pick-to-map').click();
      await id('ed-route-picker').waitFor();
      assert.equal(await id('ed-route-picker').evaluate(el=>getComputedStyle(el).position),'fixed');
      await page.keyboard.press('Escape');
    }else{
      await id('ed-from-check-drv-04').click();
      await id('ed-order-check-'+order).click();
    }
    await id('ed-to-check-drv-01').click();
    assert(await id('ed-keep-stops').isChecked());
    if(fromActive){
      assert(await id('ed-move').isDisabled());
      const choices=id('ed-scan-'+order).locator('input');
      await choices.last().check();
      await id('ed-to-check-drv-02').click();
      assert(await choices.last().isChecked());
      await id('ed-to-check-drv-02').click();
    }
    await id('ed-move').click();
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')||'null')?.orders?.[key]?.runSheetId===48211,order,{timeout:17000});
    await page.reload({waitUntil:'domcontentloaded'});
    await id('om-board').waitFor();
    const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:operations:v1')));
    assert.equal(data.orders[order].runSheetId,48211);
    for(const [key,run] of [['S0170019',48213],['S0170007',48211],['S0170021',48213],['S0170025',48214]])assert.equal(data.orders[key].runSheetId,run);
    const stops=data.runSheets[48211].stops.map(stop=>stop.id);
    assert.deepEqual(stops.filter(key=>key.startsWith('48211-s')),Array.from({length:6},(_,i)=>'48211-s'+(i+1)));
    if(fromActive)assert.equal(await id('om-handover-policy').textContent(),'No new scan required · Handover pending');
    console.log('Split to on-route driver',order,'→ 48211');
  } finally {await page.close()}
}
