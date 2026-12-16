// Browser-only Carrier demo fixtures. No Fleet requests, model injection or fabricated receipts.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const receiver = '48213', source = '48214', scanned = 'S0170025';
const id = (page, key) => page.getByTestId(key);
const toggle = (page, mode) => id(page,'om-view-toggle').locator('button[data-value="'+mode+'"]');
const visible = loc => loc.waitFor({state:'visible'});
async function capture(page, name) {
  if (!process.env.CAPTURE) return;
  await mkdir('images',{recursive:true});
  await page.screenshot({path:'images/active-'+name+'.png',animations:'disabled', timeout:10000});
}
async function queue(page) {
  await visible(id(page,'om-view-toggle'));
  if (await id(page,'rail-left-open').isVisible()) await id(page,'rail-left-open').click();
  await visible(id(page,'pending-section-toggle'));
  const count = parseInt(await id(page,'pending-count').getAttribute('aria-label'),10);
  assert(Number.isInteger(count) && count>2, 'expected populated sample queue');
  return count;
}
async function sheet(page, number) {
  await toggle(page,'list').click();
  await visible(id(page,'om-detail-panel'));
  const list=id(page,'stop-list-plan-'+number);
  if (!(await list.isVisible())) {
    const overview=id(page,'om-overview-plan-'+number);
    if (await overview.isVisible()) await overview.click();
    else {
      const open=id(page,'rail-left-open');
      if (await open.isVisible()) await open.click();
      await id(page,'runsheet-card-plan-'+number).click();
    }
  }
  await visible(list);
  return list;
}
export function assertPlacement(stops,prefix,gap,added){
  const first=stops.findIndex(k=>!k.endsWith('-wh-a') && k!=='depot');
  assert.deepEqual(stops.slice(first,first+prefix.length),prefix,'protected prefix changed');
  assert.equal(new Set(stops).size,stops.length,'duplicate stop');
  if(!gap)return;
  const [left,right]=gap;
  const pos=stops.indexOf(left);
  assert(pos>=first+prefix.length-1,'unavailable gap');
  assert.deepEqual(stops.slice(pos+1,pos+1+added.length),added,'wrong stop placement');
  if(right)assert.equal(stops[pos+1+added.length],right,'wrong next stop');
}
// The private Map replay must fail on an unsupported browser, even when
// the List order and an off-screen marker have the expected IDs.
export function assertMapPoint(point, stop) {
  const {gl,loaded,visible,run,x,y,w,h}=point;
  assert(gl && loaded && visible, 'Native WebGL2 map or stop is unavailable');
  assert.equal(run,'plan-'+receiver);
  assert.equal(point.stop,stop);
  assert(x>=0 && y>=0 && x<w && y<h, 'Stop outside the map viewport');
}
async function checkMapPoint(pin, stop) {
  await visible(pin);
  const point=await pin.evaluate(node=>{
    const map=node.closest('[data-testid="om-map"]');
    const canvas=map?.querySelector('canvas.mapboxgl-canvas');
    const ctx=canvas?.getContext('webgl2');
    const r=node.getBoundingClientRect(), b=canvas?.getBoundingClientRect();
    const x=r.left+r.width/2,y=r.top+r.height/2;
    return {gl:!!ctx && !ctx.isContextLost() && ctx.drawingBufferWidth>0,
      loaded:map?.dataset.mapLoaded==='true',run:node.dataset.routeKey,stop:node.dataset.stopId,
      visible:r.width>0 && r.height>0 && x>=0 && x<innerWidth && y>=0 && y<innerHeight &&
        getComputedStyle(node).visibility==='visible' && Number(getComputedStyle(node).opacity)>0,
      x:x-b?.left,y:y-b?.top,w:b?.width,h:b?.height};
  });
  assertMapPoint(point,stop);
  console.log('Visible WebGL2 stop',JSON.stringify(point));
}
async function mapReadback(page, order, strict, lang) {
  const list=await sheet(page, receiver);
  const row=list.locator('[data-testid^="stop-row-"]:not([data-testid*="-collect-"])').filter({has:id(page,'order-line-'+order)});
  await visible(row);
  assert.equal(await row.count(),1,order+' must occur once on Liam’s run');
  const stop=(await row.getAttribute('data-testid')).slice('stop-row-'.length);
  const orderOfStops=await list.locator('[data-testid^="stop-row-"]').evaluateAll(nodes=>nodes.map(el=>el.dataset.testid.slice(9)));
  const prefix=['48213-s1','48213-s2'];
  assert.deepEqual(orderOfStops.filter(k=>prefix.includes(k)),prefix,'first two stops must remain in order');
  assert(orderOfStops.indexOf(stop)>orderOfStops.indexOf(prefix[1]),order+' must follow the protected stop');
  await row.locator('button[title^="Show "]').first().click();
  await toggle(page,'map').click();
  const pin=page.locator('[data-testid="map-stop"][data-route-key="plan-'+receiver+'"][data-stop-id="'+stop+'"]');
  // Read the same stop's marker and order card, not arbitrary camera timing or map tile requests.
  await pin.waitFor({state:'attached'});
  if (strict) {
    await visible(page.locator('[data-testid="om-map"][data-map-loaded="true"] canvas.mapboxgl-canvas'));
    await checkMapPoint(pin,stop);
    await capture(page,lang+'-reloaded-'+order);
  }
  const card=id(page,'om-stop-order-'+order);
  if (!(await card.isVisible())) {
    if (strict) await pin.click();
    else await pin.press('Enter');
  }
  await visible(card);
  assert((await card.innerText()).includes(order),'wrong order in map card for '+stop);
  if (strict) await capture(page,lang+'-card-'+order);
  console.log('Active run: verified List + Map',receiver,order,stop);
  return {stop,orderOfStops,prefix};
}
async function receive(page, orders, transfer, strict, lang) {
  const count=await queue(page);
  let gap;
  if (transfer) {
    const list=await sheet(page,source);
    const row=list.locator('[data-testid^="stop-row-"]').filter({has:id(page,'order-line-'+scanned)});
    await row.getByRole('button',{name:/^(Change Driver|更換司機|改派司機)$/i}).first().click();
  } else {
    for (const order of orders) {
      const label=id(page,'pending-check-'+order);
      await label.click();
      assert(await label.getByRole('checkbox').isChecked(),order+' not selected');
    }
    await id(page,'om-bar-assign').click();
  }
  const bar=id(page,'om-placement-bar');
  await visible(bar);
  const runs=id(page,'om-receiving-run');
  await visible(runs);
  const target=runs.locator('option').filter({hasText:/Liam Wilson.*48213.*(?:On route|配送中)/i});
  assert.equal(await target.count(),1,'Liam not selectable on route: '+await runs.innerText());
  await runs.selectOption({value:await target.getAttribute('value')});
  const notice=id(page,'om-handover-notice');
  await visible(notice);
  assert.match(await notice.innerText(),/hand[ -]?over|pick[ -]?up|collect|取貨/i);
  const picker=id(page,transfer?'om-stop-position':'om-position-by-address');
  await visible(picker);
  if (strict) {
    if (transfer && !await id(page,'om-map').isVisible()) await toggle(page,'map').click();
    await visible(page.locator('[data-testid="om-map"][data-map-loaded="true"] canvas.mapboxgl-canvas'));
    const gaps=id(page,'om-insertion-gap');
    await visible(gaps.first());
    const onRoute=page.locator('[data-testid="om-insertion-gap"][data-after-stop="48213-s2"]');
    assert.equal(await page.locator('[data-testid="om-insertion-gap"][data-after-stop="48213-s1"]').count(),0);
    await visible(onRoute);
    gap=['48213-s2',await onRoute.getAttribute('data-before-stop')];
    assert.equal(gap[1],'48213-s3');
    await onRoute.click();
    await visible(page.locator('[data-testid="om-insertion-gap"][data-after-stop="48213-s2"][aria-pressed="true"]'));
  } else if (transfer) {
    await visible(id(page,'om-scan-review'));
    await picker.selectOption({index:1});
  } else {
    // The option number counts eligible gaps, not the original stop number.
    await picker.locator('option:not([disabled]):not([value=""])').first().waitFor({state:'attached'});
    const choices=await picker.locator('option:not([disabled]):not([value=""])').evaluateAll(nodes=>nodes.map(n=>n.value));
    const chosen=choices.find(key=>/^48213-s[2-6]$/.test(JSON.parse(key)[0]));
    assert(chosen,'no eligible gap at or after stop 2: '+choices.join(','));
    gap=JSON.parse(chosen);
    assert(!choices.some(v=>/^48213-s1$/.test(JSON.parse(v)[0])),'insertion before protected stop');
    await picker.selectOption({value:chosen});
  }
  const apply=id(page,'om-placement-apply');
  await visible(apply);
  if (transfer) {
    assert(await apply.isDisabled(),'scan decision must gate reassignment');
    await id(page,'om-override-scan').click();
    const review=await id(page,'om-scan-review').innerText();
    assert.match(review,/scan.*(?:retain|kept|preserv)|(?:keep|retain|preserv).*scan|保留原始掃描紀錄/i);
    assert.match(review,/not confirmed|pending|unconfirmed|not yet|still need|not been|尚未確認/i);
  }
  const keep=bar.getByTestId('route-tile-legs'),replan=bar.getByTestId('route-tile-replan');
  assert.equal(await keep.getByTestId('om-route-recommendation').count(),1);
  assert.equal(await bar.getByTestId('om-route-recommendation').count(),1);
  for(const tile of [keep,replan]) {
    assert.equal(await tile.locator('.om-route-impact strong').count(),transfer?2:1);
    await tile.click();
    assert.equal(await tile.getAttribute('aria-checked'),'true');
  }
  await keep.click();
  assert(await apply.isEnabled(),'cannot assign: '+await bar.innerText());
  await capture(page,lang+'-'+(transfer?'handover':'add-'+orders.length));
  await apply.click();
  await bar.waitFor({state:'detached'});
  const expected=count-(transfer?0:orders.length);
  assert.equal(await queue(page),expected,'unexpected queue count after assigning');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await queue(page),expected,'queue reverted after reload');
  for(const order of orders) assert.equal(await id(page,'pending-check-'+order).count(),0,order+' still in queue');
  if (orders.length===1 && !transfer) await visible(id(page,'pending-check-S0170062'));
  if (transfer) {
    const prior=await sheet(page,source);
    await visible(prior.getByTestId('order-line-S0170024'));
    assert.equal(await prior.getByTestId('order-line-'+scanned).count(),0,'transferred order stayed on source');
    await visible(prior.getByTestId('order-line-S0170029'));
  }
  const additions=[];
  let result;
  for(const order of orders){
    result=await mapReadback(page,order,strict,lang);
    additions.push(result.stop);
  }
  const pickup=result.orderOfStops.find(id=>id.includes('-collect-'));
  assert(pickup,'missing collection stop');
  assert(result.orderOfStops.indexOf(pickup)<result.orderOfStops.indexOf(additions[0]));
  assertPlacement(result.orderOfStops,result.prefix,gap,[pickup,...additions]);
}
async function edit(page) {
  const details=id(page,'order-delivery-details');
  await id(page,'os-edit-order').click();
  const input=page.locator('[data-testid="order-edit-name"] input, input[data-testid="order-edit-name"]').first();
  const updated='Taylor Reed';
  assert.notEqual(await input.inputValue(),updated);
  await input.fill(updated);
  await capture(page,'edit');
  await id(page,'os-edit-save').click();
  await visible(details.filter({hasText:updated}));
  await page.reload({waitUntil:'domcontentloaded'});
  await visible(details.filter({hasText:updated}));
  await visible(id(page,'os-edit-order'));
  console.log('Active order: S0170022 recipient change verified on reload');
}

export async function checkActive(browser, base, options, {strict=false,lang='en'}={}) {
  const failures=[];
  for(const [name, orders] of [['one',['S0170061']],['two',['S0170061','S0170062']],['edit',null],['transfer',[scanned]]]) {
    if (strict && !orders) continue;
    const context=await browser.newContext({...options,viewport:{width:1680,height:950}});
    const page=await context.newPage();
    page.setDefaultTimeout(18000);
    try {
      console.log('Active demo: checking '+name);
      const path=orders?'order-management/':'order-status/S0170022/';
      await page.goto(new URL('run-management/'+path+'?run=48213&lang='+lang,base).href,{waitUntil:'domcontentloaded'});
      if (orders) await receive(page,orders,name==='transfer',strict,lang);
      else await edit(page);
      console.log('Active demo PASS: '+name);
    } catch(error) {
      const detail=await page.locator('[data-testid="om-placement-bar"],[data-testid="om-assignment-blocked"],[data-testid="os-edit-error"],[data-testid="os-edit-restriction"],[role="alert"]').allTextContents().catch(()=>[]);
      console.error('Active demo FAILED: '+name,detail.join(' ').slice(0,650),error.stack);
      await capture(page,lang+'-error-'+name).catch(()=>{});
      failures.push(name);
    } finally {await context.close()}
  }
  assert.equal(failures.length,0,'Failed active demo scenarios: '+failures.join(', '));
}


// Standalone diagnostic. Keep the deployed smoke runner and its options intact.
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const base=new URL(process.argv[2]);
  assert(['127.0.0.1','localhost','[::1]'].includes(base.hostname) &&
    base.pathname.endsWith('/') && base.protocol==='http:', 'Use a local Carrier preview URL ending with /');
  const {chromium}=createRequire(import.meta.url)('playwright-core');
  const browser=await chromium.launch({
    ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),
    chromiumSandbox:true,headless:process.env.HEADLESS==='1'
  });
  try {
    const probe=await browser.newPage();
    const ok=await probe.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
    await probe.close();
    console.log('Browser',browser.version(),'WebGL2',ok);
    assert(ok,'WebGL2 unavailable. No Map outcome can be accepted.');
    for (const lang of ['en','zh-TW']) {
      console.log('Carrier Map verification',lang);
      await checkActive(browser,base,{locale:lang==='en'?'en-AU':lang,timezoneId:'Australia/Sydney'},{strict:true,lang});
    }
  } finally {await browser.close()}
}
