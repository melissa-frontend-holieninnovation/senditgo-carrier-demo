// Exercise the real Carrier sample controls in separate, disposable contexts.
import assert from 'node:assert/strict';

async function checkNewShift(page,base) {
  const id=key=>page.getByTestId(key);
  const title='Metro West AM practice';
  const editor=id('rp-shift-editor');
  const buttons=page.locator('[data-testid^="rp-shift-open-"]');
  const identities=()=>buttons.evaluateAll(nodes=>nodes.map(n=>n.dataset.testid));
  const stored=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>/:(regions|shifts):v1$/.test(key))));
  const open=async()=>{
    await id('rp-region-reg-west').click();
    await id('rp-shift-new').waitFor();
  };
  async function begin(){
    await id('rp-shift-new').click();
    assert.equal(await editor.getAttribute('data-shift'),'new');
    await id('rp-shift-name').locator('input').fill(title);
    await editor.getByTestId('rp-day-5').click();
    const times=await id('rp-times').innerText();
    for(const time of ['05:30','07:00','13:00']) assert(times.includes(time),time);
    await id('rp-rules-edit').click();
    const boxes=id('rp-rules-form').getByRole('checkbox');
    assert.equal(await boxes.count(),3);
    await boxes.nth(2).press('Space');
    return boxes.evaluateAll(nodes=>nodes.map(node=>node.checked));
  }
  await page.goto(new URL('run-management/route-planning/',base).href,{waitUntil:'domcontentloaded'});
  await open();
  const initial=await identities(), before=await stored();
  assert(initial.includes('rp-shift-open-101'));
  await begin();
  await id('rp-shift-cancel').click();
  await editor.waitFor({state:'detached'});
  assert.deepEqual(await identities(),initial);
  assert.deepEqual(await stored(),before,'discard wrote a practice shift');
  const rules=await begin();
  await id('rp-shift-apply').click();
  const added=buttons.filter({hasText:title});
  await added.waitFor();
  const newId=await added.getAttribute('data-testid');
  assert(!initial.includes(newId));
  await id('rp-save-draft').click();
  const confirm=id('confirm-primary');
  assert.match(await confirm.innerText(),/save as draft/i);
  await confirm.click();
  await page.locator('[data-testid="rp-save-draft"]:disabled').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await open();
  assert.deepEqual((await identities()).sort(),[...initial,newId].sort());
  assert.equal(await added.getAttribute('data-testid'),newId);
  if(await added.getAttribute('aria-expanded')!=='true')await added.click();
  assert.equal(await editor.getAttribute('data-shift'),newId.slice('rp-shift-open-'.length));
  for(const day of [1,2,3,4,5,6,0]){
    assert.equal(await editor.getByTestId('rp-day-'+day).getAttribute('aria-checked'),String(day>=1&&day<=4));
  }
  await id('rp-rules-edit').click();
  assert.deepEqual(await id('rp-rules-form').getByRole('checkbox').evaluateAll(nodes=>nodes.map(node=>node.checked)),rules);
  const west=await page.evaluate(()=>JSON.parse(localStorage.getItem('sg-public-au-v1:regions:v1')).find(r=>r.id==='reg-west'));
  assert.equal(west.status,'draft');
  console.log('Route Planning: discard untouched, saved Metro West draft reopened with Monday–Thursday and three rules',newId);
}

async function checkReplacement(page,base) {
  const id=key=>page.getByTestId(key);
  const go=path=>page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});
  async function visibleRuns(){
    await go('run-management/run-sheets/');
    const rows=id('rs-table').locator('[data-testid^="rs-tr-"]');
    await rows.first().waitFor();
    return rows.evaluateAll(items=>items.map(el=>el.dataset.testid).sort());
  }
  const stored=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>/:(operations|shifts):v1$/.test(key))));
  // Cell IDs encode shift ID and calendar date. Compare every driver, including
  // untouched cells and vacancies. Equal totals can conceal a swapped driver.
  const grid=()=>id('alloc-grid').locator('[data-testid^="alloc-cell-"]').evaluateAll(cells=>cells.map(cell=>{
    const slot=cell.dataset.testid.slice('alloc-cell-'.length);
    const drivers=[...cell.querySelectorAll('button[data-testid^="alloc-name-"]')].map(n=>n.dataset.testid.slice(('alloc-name-'+slot+'-').length)).sort();
    return {slot,drivers};
  }));
  const runs=await visibleRuns();
  await go('roster/');
  await id('roster-view-shift').click();
  await id('alloc-auto').waitFor();
  const before=await stored(), original=await grid();
  assert(original.length);
  await id('alloc-auto').click();
  await id('alloc-review').waitFor();
  const suggested=await grid();
  assert.notDeepEqual(suggested,original);
  await id('alloc-discard').click();
  assert.deepEqual(await grid(),original,'discard changed a driver or date');
  await id('alloc-auto').click();
  await id('alloc-review').waitFor();
  assert.deepEqual(await grid(),suggested);
  const expected=structuredClone(suggested);
  const names=id('alloc-grid').locator('button[data-testid^="alloc-name-"]:not(.bad)');
  let change;
  for (const button of await names.all()) {
    const nameId=await button.getAttribute('data-testid');
    const cell=expected.find(row=>nameId.startsWith('alloc-name-'+row.slot+'-'));
    const old=nameId.slice(('alloc-name-'+cell.slot+'-').length);
    await button.click();
    await id('alloc-replacing').waitFor();
    const candidate=id('alloc-available').locator('[data-testid^="alloc-cand-"]').first();
    if (!await candidate.count()){await id('alloc-panel-cancel').click(); continue;}
    const next=(await candidate.getAttribute('data-testid')).slice('alloc-cand-'.length);
    assert(cell.drivers.includes(old)&&!cell.drivers.includes(next));
    assert.match(cell.slot,/^\d+@\d{4}-\d{2}-\d{2}$/);
    await candidate.click();
    await id('alloc-panel-apply').click();
    await id('alloc-panel').waitFor({state:'detached'});
    cell.drivers=cell.drivers.map(uid=>uid===old?next:uid).sort();
    change={slot:cell.slot,old,next};
    break;
  }
  assert(change,'sample must include an eligible replacement');
  assert.deepEqual(await grid(),expected,'replacement changed an unrelated assignment');
  await id('alloc-review').click();
  await id('alloc-changes').waitFor();
  await id('alloc-confirm-back').click();
  assert.deepEqual(await grid(),expected,'review lost a draft change');
  await id('alloc-review').click();
  await id('alloc-confirm').click();
  await id('alloc-confirmed').waitFor();
  assert.deepEqual(await grid(),expected);
  assert.deepEqual(await stored(),before,'confirm modified run sheets or recurring driver pools');
  await page.reload({waitUntil:'domcontentloaded'});
  await id('alloc-auto').waitFor();
  assert.deepEqual(await grid(),expected,'confirmed driver/date/shift lost after reload');
  assert.equal(await id('alloc-review').count(),0,'confirmed roster replayed as draft');
  assert.deepEqual(await visibleRuns(),runs,'run sheet identities changed after confirming roster');
  console.log('Roster: exact discard, replacement and confirmed readback without creating runs',change);
}

export async function checkCoverage(browser,base,options){
  for(const check of [checkNewShift,checkReplacement]){
    const context=await browser.newContext({...options,viewport:{width:1440,height:900}});
    try{
      const page=await context.newPage();
      page.setDefaultTimeout(15000);
      await check(page,base);
    }finally{await context.close()}
  }
}
