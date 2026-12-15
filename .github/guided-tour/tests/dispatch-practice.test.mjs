import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tours} from '../src/tours/index.js';
const guide = id => tours.find(t => t.id === id);
const actions = id => guide(id).steps.filter(s=>s.advanceOn==='click').map(s=>s.prompts[0].target);
test('Show the five-order risk before selecting Sophie, isolate one order and never transfer',()=>{
  const g=guide('express-dispatch');
  assert.equal(g.steps.length,12);
  assert.equal(g.steps.at(-1).advanceOn,'next');
  assert.doesNotMatch(JSON.stringify(g),/ed-review|Review Moves|practiceTask/);
  assert.match(g.steps[0].prompts[0].text,/five/);
  assert.match(g.steps[0].prompts[0].textZh,/5 筆/);
  assert.deepEqual(actions(g.id),['ed-from-check-drv-04', ...[26,27,28,30].map(n=>'ed-order-check-S01700'+n),'ed-to-check-drv-05','ed-map-drv-05',g.steps[10].prompts[0].target]);
  assert.match(g.steps[10].prompts[0].target,/target-shift-select/);
  assert.ok(g.steps[10].waitForChoice);
  assert.equal(g.steps[10].prompts[0].side,"left");
  assert.match(g.steps[10].skipWhen,/ed-move.*:not\(:disabled\)/);
  assert.equal(g.steps.at(-1).prompts[0].target,'ed-move');
});
test('Weekly practice reviews and discards; the existing driver tour offers a direct switch',()=>{
  const g=guide('roster-auto-assign');
  const driver=g.steps[4].prompts[0].target;
  assert.match(driver,/button.*alloc-name-.*:not\(\.bad\)/);
  assert.deepEqual(actions(g.id),['roster-view-shift','alloc-auto',driver,'alloc-release','alloc-review','alloc-confirm-back','alloc-discard','roster-view-driver']);
  assert.equal(g.steps[6].prompts[0].target,'alloc-summary');
  assert.equal(g.steps.at(-1).prompts[0].target,'roster-week-board');
  for(const step of [g.steps.at(-1),guide('roster').steps[0]]){
    for (const key of ['text','textZh']) for (const word of ['Free','On duty','Available']) assert.ok(step.prompts[0][key].includes(word));
  }
  assert.equal(guide('roster').steps[1].relatedTour,'roster-auto-assign');
  assert.ok(guide('roster-auto-assign').restartFresh);
});
test('Readers can switch languages without restarting a draft or clicking a product control',()=>{
  const engine=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
  assert.ok(engine.includes('data-sgt="language"'));
  assert.ok(engine.includes('step.waitForChoice'));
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
