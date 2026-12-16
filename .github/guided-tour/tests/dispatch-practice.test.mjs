import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tours} from '../src/tours/index.js';
import {findTour} from '../src/engine.js';
const guide = id => tours.find(t => t.id === id);
// By driver Auto-Assign (design v4): the clicks both Roster tours ask for, in order.
const BY_DRIVER = [
  'css:[data-testid^="roster-select-"][data-testid$="-drv-03"]',
  'css:[data-testid^="roster-select-"][data-testid$="-drv-05"]',
  'roster-auto-driver-run',
  'roster-auto-driver-discard',
  'css:[data-testid="roster-selection-bar"] [data-testid$="-clear"]'];
const actions = id => guide(id).steps.filter(s=>s.advanceOn==='click').map(s=>s.prompts[0].target);

// Replan Orders, map first (design v4, 16 Dec 2026).
// calibration: putting the old Change Driver panel back (a `cd-add-idle-drv-05` click and **Receiving drivers** in a
// prompt) turned the first test red; deleting `allow` from the add-target step turned the second red; both restored.
test('Replan Orders replaces the Change Driver panel tour on the Order Management map and keeps both old links',()=>{
  const g=guide('replan-orders');
  assert.ok(g,'the tour has the id replan-orders');
  for (const old of ['change-driver','express-dispatch'])
    assert.equal(findTour(tours,old),g,`the old ${old} link opens the Replan Orders tour`);
  assert.equal(guide('change-driver'),undefined);
  assert.equal(guide('express-dispatch'),undefined,'no tour still lives on the retired Replan Orders page');
  assert.ok(g.steps.every(s=>s.route==='/run-management/order-management'));
  assert.doesNotMatch(JSON.stringify(g),/\\?"ed-|\\?"cd-|Change Driver|改派司機|Receiving drivers|重新規劃訂單|Split orders|Move Order|express-dispatch\/|Simulat|模擬/);
  // The visitor opens, ticks, starts Replan Orders, picks and reviews; the tour clicks nothing itself and never Assign.
  assert.deepEqual(actions(g.id),[
    'css:[data-testid="om-view-toggle"] button[data-value="map"]',
    'css:[data-testid="map-driver"][data-driver-uid="drv-03"]',
    'css:[data-testid="om-replan-run-card"] [data-testid="om-select-remaining"]',
    'css:[data-testid="om-replan-run-card"] [data-testid="om-pick-S0170023"]',
    'om-bar-reassign',
    'css:[data-testid="map-stop"][data-stop-id="48214-s3"]',
    'om-replan-split',
    'css:[data-testid="map-stop"][data-stop-id="48213-s5"]',
    'css:[data-testid="map-overlap-option"][data-target-id="plan-48212"]',
    'om-replan-review',
    'css:[data-testid="om-replan-bar"] [data-testid$="-clear"]',
    'om-replan-confirm-discard',
    'css:[data-testid="om-selection-bar"] [data-testid$="-clear"]']);
  const words = JSON.stringify(g);
  for (const label of ['**Replan Orders**','**Suggested**','**Split by nearest**','**Review**','**Keep existing scan**','**Cancel**','**Discard**'])
    assert.ok(words.includes(label), label);
  for (const label of ['**重新安排訂單**','**建議**','**依最近分配**','**檢視**','**沿用原掃描**','**取消**','**捨棄**'])
    assert.ok(words.includes(label), label);
  for (const never of ['om-replan-assign','om-replan-save','om-replan-confirm-save','om-replan-assign-rest'])
    assert.ok(!actions(g.id).includes(never), `${never} is never clicked`);
  assert.match(g.end.text,/Nothing was sent/);
});

test('A Replan Orders step that needs Cmd or Ctrl moves on once its result is on screen, and every map step explains a map that did not load',()=>{
  const g=guide('replan-orders');
  for (const [id, skip] of [['select-route',/map-route-chip.*plan-48213/],['add-target',/^om-replan-split$/]]) {
    const step=g.steps.find(s=>s.id===id);
    assert.equal(step.advanceOn,'next',id);
    assert.match(step.skipWhen,skip,id);
    assert.ok(step.allow,id+' lets the visitor Cmd or Ctrl-click the marker');
    assert.match(step.prompts[0].text,/Hold Cmd or Ctrl/,id);
    assert.match(step.prompts[0].textZh,/按住 Cmd 或 Ctrl/,id);
  }
  // A visitor who skipped the Cmd or Ctrl-click still gets the Orders ticked; one target means nothing to split.
  const remaining=g.steps.find(s=>s.id==='select-remaining');
  assert.match(remaining.skipWhen,/om-selection-bar.*-clear/,'skipped as soon as anything is selected');
  const untick=g.steps.find(s=>s.id==='untick-order');
  assert.ok(untick.untick);
  assert.match(untick.skipWhen,/:not\(:checked\)/);
  const split=g.steps.find(s=>s.prompts[0].target==='om-replan-split');
  assert.equal(split.unavailable.action,'continue');
  assert.equal(split.unavailable.nextStep,'review','one target: nothing to split or re-target, straight to Review');
  const olivia=g.steps.find(s=>/plan-48212/.test(s.prompts[0].target) && /overlap-option/.test(s.prompts[0].target));
  assert.match(olivia.unavailable.when,/map-overlap-chooser.*:not\(:has\(\[data-target-id="plan-48212"\]\)\)/);
  assert.equal(olivia.unavailable.nextStep,'review');
  // Later on the demo clock Liam's remaining stops lock: the tour finishes with the reason instead of "Can't find".
  const replan=g.steps.find(s=>s.prompts[0].target==='om-bar-reassign');
  assert.equal(replan.unavailable.action,'finish');
  assert.match(replan.unavailable.message,/10 minutes or less/);
  const map=g.steps.filter(s=>/map-driver|map-stop/.test(JSON.stringify(s.prompts[0].target)));
  assert.ok(map.length>=5);
  for (const step of map) assert.match(step.unavailable?.when||'',/data-map-state="failed"/,JSON.stringify(step.prompts[0].target));
  // The handover keeps the existing scan by default; Assign is only pointed at.
  const scan=g.steps.flatMap(s=>s.prompts).find(p=>JSON.stringify(p.target).includes('om-replan-scan-'));
  assert.match(scan.text,/\*\*Keep existing scan\*\* is the default/);
  const cancel=g.steps.find(s=>/om-replan-bar.*-clear/.test(s.prompts[0].target));
  assert.equal(cancel.prompts[1].target,'om-replan-assign');
  assert.equal(cancel.prompts[1].kind,'callout');
});

test('Weekly practice reviews and discards; the existing driver tour offers a direct switch',()=>{
  const g=guide('roster-auto-assign');
  const driver=g.steps[4].prompts[0].target;
  assert.match(driver,/button.*alloc-name-.*:not\(\.bad\)/);
  // By shift is kept step for step; By driver Auto-Assign follows (design v4): two ticks, Auto-Assign, the review,
  // Discard Changes, Clear selection. Confirm is never clicked.
  assert.deepEqual(actions(g.id),['roster-view-shift','alloc-auto',driver,'alloc-release','alloc-review','alloc-confirm-back','alloc-discard','roster-view-driver',
    ...BY_DRIVER]);
  assert.equal(g.steps[6].prompts[0].target,'alloc-summary');
  const board=g.steps.findIndex(s=>s.prompts[0].target==='roster-week-board' && s.advanceOn==='next');
  assert.equal(board,g.steps.length-7,'the By driver Auto-Assign steps come after the week board');
  for(const step of [g.steps[board],guide('roster').steps[0]]){
    for (const word of ['Free','On duty','Available']) assert.ok(step.prompts[0].text.includes(word));
    for (const word of ['空閒','值勤','可排班']) assert.ok(step.prompts[0].textZh.includes(word));
  }
  // A role with no tick boxes skips By driver Auto-Assign: the Roster tour goes on to open a driver, the practice ends.
  const firstTick=(id)=>guide(id).steps.find(s=>s.prompts[0].target===BY_DRIVER[0]);
  assert.equal(firstTick('roster').unavailable.nextStep,'open-driver');
  assert.equal(firstTick('roster-auto-assign').unavailable.action,'finish');
  for (const id of ['roster','roster-auto-assign']) assert.match(firstTick(id).unavailable.when,/:not\(:has\(\[data-testid\^="roster-select-"\]\)\)/);
  assert.equal(guide('roster').steps[1].relatedTour,'roster-auto-assign');
  assert.ok(guide('roster-auto-assign').restartFresh);
});

test('Readers can switch languages without restarting a draft or clicking a product control',()=>{
  const engine=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
  assert.ok(engine.includes('data-sgt="language"'));
  assert.doesNotMatch(engine,/waitForChoice|NSW PM|ed-driver-dialog|os-edit-save/,'no tour-specific hacks for retired screens');
});

test('Current guide and retired practice links share the native OM destination',async()=>{
  const {runExample}=await import('../src/run-example.js');
  for(const lang of ['en','zh-TW']) for(const task of ['transfer','batch','recover','place']){
    const url=new URL(runExample(task,lang));
    assert(url.pathname.endsWith('/run-management/order-management/'));
    assert.equal(url.searchParams.get('lang'),lang);
    assert.equal(url.searchParams.get('run'),'48213');
    assert.equal(url.searchParams.get('sheet'),task==='transfer'?'48214':null);
    assert.equal(url.searchParams.get('view'),task==='transfer'?'list':'map');
  }
  for(const file of ['dispatch.html','engine.js'])
    assert.match(readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),/runExample\(/);
});
