import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tours} from '../src/tours/index.js';
import {findTour} from '../src/engine.js';
const guide = id => tours.find(t => t.id === id);
const actions = id => guide(id).steps.filter(s=>s.advanceOn==='click').map(s=>s.prompts[0].target);

test('Change Driver replaces Replan Orders on Order Management and keeps the old link',()=>{
  const g=guide('change-driver');
  assert.equal(findTour(tours,'express-dispatch'),g,'the old express-dispatch link opens the Change Driver tour');
  assert.equal(guide('express-dispatch'),undefined,'no tour still lives on the retired Replan Orders page');
  assert.ok(g.steps.every(s=>s.route==='/run-management/order-management'));
  assert.doesNotMatch(JSON.stringify(g),/\\?"ed-|Replan Orders|重新規劃訂單|Split orders|Move Order|express-dispatch\/|Simulat|模擬/);
  // The visitor ticks, opens the panel and picks the receiver; the tour clicks nothing itself.
  assert.deepEqual(actions(g.id),[
    'css:[data-testid="om-view-toggle"] button[data-value="list"]','om-overview-plan-48213',
    'css:[data-testid="om-pick-S0170020"]:not(:disabled)','om-bar-reassign','cd-add-idle-drv-05']);
});

test('A Change Driver step that needs a choice asks for it and moves on once it is made',()=>{
  const g=guide('change-driver');
  for (const id of ['choose-shift','choose-where']) {
    const step=g.steps.find(s=>s.id===id);
    assert.equal(step.advanceOn,'next',id);
    assert.match(step.skipWhen,/option:checked:not\(\[value=""\]\)/,id);
    assert.ok(step.allow,id+' lets the visitor use the select');
  }
  const tick=g.steps.find(s=>s.id==='tick-order');
  assert.match(tick.skipWhen,/:checked/);
  assert.equal(tick.unavailable.action,'finish','a locked stop 4 ends with an explanation, never a forced tick');
  assert.match(tick.unavailable.message,/10 minutes or less/);
  const last=g.steps.at(-1);
  assert.equal(last.advanceOn,'next');
  assert.match(last.prompts[0].text,/finish without selecting it/);
  assert.match(g.end.text,/Nothing was sent/);
  const scan=g.steps.flatMap(s=>s.prompts).find(p=>p.target==='cd-scan-S0170020');
  assert.match(scan.text,/\*\*Keep existing scan\*\* is the default/);
});

test('Weekly practice reviews and discards; the existing driver tour offers a direct switch',()=>{
  const g=guide('roster-auto-assign');
  const driver=g.steps[4].prompts[0].target;
  assert.match(driver,/button.*alloc-name-.*:not\(\.bad\)/);
  assert.deepEqual(actions(g.id),['roster-view-shift','alloc-auto',driver,'alloc-release','alloc-review','alloc-confirm-back','alloc-discard','roster-view-driver']);
  assert.equal(g.steps[6].prompts[0].target,'alloc-summary');
  assert.equal(g.steps.at(-1).prompts[0].target,'roster-week-board');
  for(const step of [g.steps.at(-1),guide('roster').steps[0]]){
    for (const word of ['Free','On duty','Available']) assert.ok(step.prompts[0].text.includes(word));
    for (const word of ['空閒','值勤','可排班']) assert.ok(step.prompts[0].textZh.includes(word));
  }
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
