import test from 'node:test';
import assert from 'node:assert/strict';
import { tours } from '../src/tours/index.js';
import * as engine from '../src/engine.js';

function at(id,target) {
  return tours.find(t=>t.id===id).steps.flatMap(step=>step.prompts)
    .find(p=>(p.target.testid||p.target)===target);
}
test('Map/List describes the switch, not an unrelated marker',()=>{
  const cue=at('order-management','om-view-toggle');
  assert.match(cue.text,/Map.*List/);
  assert.match(cue.textZh,/地圖.*清單/);
  for(const words of [cue.text,cue.textZh]) {
    assert.doesNotMatch(words,/Select all eligible/);
  }
});
test('a disabled action explains its prerequisite and a finished record is not an action menu',()=>{
  const add=at('order-status','re-add');
  // Run Sheets are for following a run: the tour points at no change controls there.
  for (const id of ['rs-reorder-simulate','rs-reorder','rs-stop-actions','rs-optimise'])
    assert.equal(at('run-sheets',id), undefined, id);
  const items = tours.find(t=>t.id==='run-sheets').steps[3].prompts;
  assert.equal(items.length,1);
  assert.match(items[0].text,/Open in Order Status/);
  assert.match(items[0].textZh,/訂單狀態/);
  assert.doesNotMatch(JSON.stringify(tours.find(t=>t.id==='run-sheets')),/read-only view|僅供查閱/);
  assert.match(add.text,/comment/);
  assert.match(add.textZh,/備註/);
  for(const s of Object.values(at('run-sheets','os-exceptions')))
    assert.doesNotMatch(String(s),/Edit Order|Delay Delivery/);
});
test('Assign places an Order and changes nothing until applied; a single day is not a whole shift',()=>{
  for(const id of ['dispatcher-day','order-management']){
    const a=at(id,'pending-order-add-');
    assert.match(a.text,/Nothing changes until you apply it/);
    assert.match(a.textZh,/套用之前不會有任何變更/);
    assert.doesNotMatch(a.text,/assigned|receipt/i);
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
