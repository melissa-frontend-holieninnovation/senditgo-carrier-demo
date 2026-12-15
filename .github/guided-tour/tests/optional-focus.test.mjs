import test from 'node:test';
import assert from 'node:assert/strict';
import { installGuard } from '../src/guard.js';
import { onRoad } from '../src/tours/on-road.js';

// Drive the actual capture handler. The DOM fixture treats the queue as a
// label with a native checkbox, and the toolbar changes as selection changes.
function fixture(step) {
  const listeners = {};
  const win = {
    addEventListener: (name, fn) => { listeners[name] = fn; },
    getComputedStyle: el => ({visibility: el.hidden ? 'hidden' : 'visible'}),
  };
  const controls = [];
  const doc = {
    querySelector: () => null,
    querySelectorAll: css => controls.filter(el => css.includes(el.selector)),
  };
  function node(name, selector) {
    const el = {
      name, selector, tabIndex: 0,
      getClientRects: () => [{}],
      closest: css => (selector && css.includes(selector)) || (el.disabled && css.includes(':disabled')) ? el : null,
      focus: () => { doc.activeElement = el; }
    };
    if (selector) controls.push(el);
    return el;
  }
  const guide = ['Language','Leave','Next'].map(name => node(name));
  const root = {
    hasAttribute: () => false, querySelector: () => null,
    querySelectorAll: () => guide, contains: el => guide.includes(el)
  };
  const state = {root, tour: onRoad, index: step-1};
  installGuard(win,doc,()=>state,()=>null,()=>{});
  guide.at(-1).focus();
  function send(key='Tab',shiftKey=false) {
    let blocked = false;
    listeners.keydown({target:doc.activeElement,type:'keydown',key,shiftKey,isTrusted:true,
      preventDefault(){blocked = true;},stopImmediatePropagation(){}});
    return [doc.activeElement.name,blocked];
  }
  return {node,state,send};
}

test('on-road edit allows Tab to the input and Shift+Tab back without exposing Save',()=>{
  const {node,send}=fixture(2);
  node('Save','[data-testid="os-edit-save"]');
  node('Name','[data-testid="order-edit-delivery-fields"] input');
  node('Hidden','[data-testid="order-edit-delivery-fields"] input').hidden=true;
  assert.deepEqual(send(),['Name',true]);
  assert.deepEqual(send('ArrowLeft'),['Name',false]);
  assert.deepEqual(send('Tab',true),['Next',true]);
  assert.deepEqual(send(),['Name',true]);
  assert.deepEqual(send(),['Language',true]);
  assert.deepEqual(send('Tab',true),['Name',true]);
});

test('on-road queue rechecks enabled buttons, excludes unrelated controls and returns to the guide',()=>{
  const {node,send,state}=fixture(6);
  node('Checkbox','[data-testid="pending-check-S0170061"]');
  node('Wrong order','[data-testid="pending-check-S0170060"]');
  node('Other navigation','[data-testid="tab-order-status"]');
  const assign=node('Assign','[data-testid="om-bar-assign"]');
  assign.disabled=true;
  assert.deepEqual(send(),['Checkbox',true]);
  assert.deepEqual(send(' '),['Checkbox',false]);
  assert.deepEqual(send(),['Language',true]);
  assign.disabled=false;
  assert.deepEqual(send('Tab',true),['Assign',true]);
  assert.deepEqual(send('Enter'),['Assign',false]);
  assert.deepEqual(send(),['Language',true]);
  state.ended=true;
  assert.deepEqual(send('Tab',true),['Next',true]);
  assert.deepEqual(send(),['Language',true]);
});

test('on-road narration separates preview from assignment and points at the actual controls',()=>{
  const [edit,queue]=[onRoad.steps[1],onRoad.steps[5]];
  assert.equal(edit.prompts[0].target,'order-edit-name');
  assert.equal(queue.prompts[1].target,'css:[data-testid="pending-check-S0170061"]:not(:disabled)');
  assert.match(queue.prompts[0].text,/stop 2/i);
  assert.match(queue.prompts[0].textZh,/第 2 站/);
  for (const key of ['text','textZh']) {
    assert.match(queue.prompts[1][key],/Assign/);
    assert.doesNotMatch(queue.prompts[0][key],/Choose Liam|選擇 Liam/);
  }
});
