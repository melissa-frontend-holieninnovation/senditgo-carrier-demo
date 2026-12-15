import test from 'node:test';
import assert from 'node:assert/strict';
import { readAssignment } from '../src/assignment.js';

function read(fields = {}, zh = false) {
  const elements = { '.om-placement-context': 'S0170061 · Unallocated Orders', ...fields };
  return readAssignment({querySelector(key) {
    const value = elements[key];
    return typeof value === 'string' ? {textContent: value} : value;
  }}, zh);
}
const route = {'.om-placement-receiver strong':'Sophie Taylor', '.om-placement-receiver span:not(.om-placement-dot)':'Run Sheet 48214'};
const apply = {'[data-testid="om-placement-apply"]': {disabled:false}};
const newRun = {'.om-placement-fields select':{value:'driver', selectedOptions:[{textContent:'Alex'}]}};
test('Assign identifies this order as a draft, not a previous confirmation', () => {
  const draft = read();
  assert.equal(draft.order, 'S0170061');
  assert.equal(draft.status, 'Draft');
  assert.equal(draft.target, '');
  assert.match(draft.next, /route/);
  assert.equal(read({'.om-placement-context': 'S0170061 · From Run Sheet 48214'}), null);
});
test('route and stop follow the current choice', () => {
  const draft = read(route);
  assert.equal(draft.target, 'Sophie Taylor · Run Sheet 48214');
  assert.match(draft.next, /\+/);
  const ready = read({...route, ...apply, '.om-placement-position':'Selected position · After Stop 4'});
  assert.equal(ready.detail, 'After Stop 4');
  assert.match(ready.next, /select Assign\./);
  assert.equal(ready.status, 'Draft');
});
test('new driver needs a shift and the original create control', () => {
  assert.match(read(newRun).next, /shift/);
  assert.match(read({...newRun,...apply}).next, /Create run sheet/);
  assert.equal(read(newRun, true).status, '草稿');
});
test('disabled, submitting and empty routes do not imply success', () => {
  assert.match(read({'[data-testid="om-placement-apply"]':{disabled:true}}).next,/Check/);
  assert.match(read({'.om-placement-header button':{disabled:true}}).status,/Assigning/);
  assert.match(read({'.om-placement-header h3':'No eligible routes'}).next,/No eligible/);
});

test('a failed OM map cannot silently accept a direct assignment or suggest it was saved', async () => {
  const { mapBlock } = await import('../src/assignment.js');
  assert.equal(mapBlock(null, false), null);
  const failed = {querySelector: () => null};
  assert.match(mapBlock(failed, false).message, /not assigned/i);
  assert.match(mapBlock(failed, true).message, /尚未指派/);
  assert.match(mapBlock({querySelector: () => ({})}, false).message, /Retry/);
  assert.doesNotMatch(mapBlock(failed, false).message, /Retry/);
});

test('accessible insertion choices map to the current enabled gaps, not their DOM order', async () => {
  const { placementOptions } = await import('../src/assignment.js');
  const gap = (n, disabled=false) => ({
    dataset:{afterStop:'a'+n,beforeStop:'b'+n},disabled,
    getAttribute:key=>({'aria-label':'Position '+n+'. After '+n,'aria-pressed':n===2?'true':'false'}[key]),
  });
  const first=gap(1), second=gap(2);
  const choices=placementOptions([second,gap(3,true),first]);
  assert.deepEqual(choices.map(x=>x.number),[1,2]);
  assert.equal(choices[1].button,second);
  assert.equal(choices[1].selected,true);
  assert.notEqual(choices[0].key,choices[1].key);
  assert.equal(placementOptions([]).length,0);
  assert.equal(placementOptions([gap(1),gap(1)]).length,0);
});
test('Active guidance names the enabled immediate action and draft alternative in both languages',()=>{
 const active={...route,'[data-testid="om-stage"]':{},'[data-testid="om-placement-apply"]':{textContent:'Assign now'}};
 assert.match(read(active).next,/Assign now.*Add to draft/);
 active['[data-testid="om-placement-apply"]'].textContent='立即指派';
 assert.match(read(active,true).next,/立即指派.*加入草稿/);
});
