import test from 'node:test';
import assert from 'node:assert/strict';
import { readOnlyRunSheets } from '../src/tours/run-sheets.js';
import { tours } from '../src/tours/index.js';
import * as engine from '../src/engine.js';

function at(id,target) {
  return tours.find(t=>t.id===id).steps.flatMap(step=>step.prompts)
    .find(p=>(p.target.testid||p.target)===target);
}
test('Map/List describes the switch, not an unrelated marker',()=>{
  const cue=at('order-management','om-view-toggle');
  for(const words of [cue.text,cue.textZh]) {
    assert.match(words,/Map.*List/);
    assert.doesNotMatch(words,/Select all eligible/);
  }
});
test('a disabled action explains its prerequisite and a finished record is not an action menu',()=>{
  const move=at('run-sheets','rs-reorder-simulate');
  const add=at('order-status','re-add');
  if (readOnlyRunSheets) {
    assert.equal(move, undefined);
    assert.equal(at('run-sheets','rs-reorder'), undefined);
    assert.equal(at('run-sheets','rs-stop-actions'), undefined);
    const items = tours.find(t=>t.id==='run-sheets').steps[3].prompts;
    assert.equal(items.length,1);
    assert.match(items[0].text,/Open in Order Status/);
    assert.match(items[0].textZh,/訂單狀態/);
  } else {
    assert.match(move.text,/disabled/);
    assert.match(move.textZh,/無法/);
  }
  assert.match(add.text,/comment/);
  assert.match(add.textZh,/備註/);
  for(const s of Object.values(at('run-sheets','os-exceptions')))
    assert.doesNotMatch(String(s),/Edit Order|Delay Delivery/);
});
test('assignment is a draft, never a receipt; a single day is not a whole shift',()=>{
  for(const id of ['dispatcher-day','order-management']){
    const a=at(id,'pending-order-add-');
    assert.match(a.text,/draft.*not assigned/i);
    assert.match(a.textZh,/尚未指派/);
  }
  const day=at('roster','roster-shifts-select-all');
  assert.match(day.text,/Assign All/);
  assert.match(day.textZh,/Assign All/);
});
test('screen reader cues clear on pause and only change with visible words',()=>{
  const live={textContent:'old'};
  engine.syncSpeech(live,'**Assign**');
  assert.equal(live.textContent,'Assign');
  engine.syncSpeech(live,'');
  assert.equal(live.textContent,'');
  let writes=0;
  engine.syncSpeech({get textContent(){return 'Next'},set textContent(v){writes++}},'Next');
  assert.equal(writes,0);
});
