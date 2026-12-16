import test from 'node:test';
import assert from 'node:assert/strict';
import { installGuard } from '../src/guard.js';
import { changeDriver } from '../src/tours/change-driver.js';
import { onRoad } from '../src/tours/on-road.js';

// Drive the actual capture handler. The DOM fixture treats the queue as a
// label with a native checkbox, and the toolbar changes as selection changes.
function fixture(step, tour = changeDriver) {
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
  const state = {root, tour, index: step-1};
  installGuard(win,doc,()=>state,()=>null,()=>{});
  guide.at(-1).focus();
  function send(key='Tab',shiftKey=false) {
    let blocked = false;
    listeners.keydown({target:doc.activeElement,type:'keydown',key,shiftKey,isTrusted:true,
      preventDefault(){blocked = true;},stopImmediatePropagation(){}});
    return [doc.activeElement.name,blocked];
  }
  function click(el) {
    let blocked = false;
    listeners.click({target:el,type:'click',isTrusted:true,preventDefault(){blocked = true;},stopImmediatePropagation(){}});
    return blocked;
  }
  return {node,state,send,click};
}

const at = id => changeDriver.steps.findIndex(step => step.id === id) + 1;

test('a step that asks for a choice lets Tab reach only its own select, and Shift+Tab back to the guide',()=>{
  const {node,send}=fixture(at('choose-shift'));
  node('Other shift','[data-testid="cd-shift-idle-drv-06"]');
  node('Shift','[data-testid="cd-shift-idle-drv-05"]');
  node('Assign','[data-testid="cd-assign"]');
  assert.deepEqual(send(),['Shift',true]);
  assert.deepEqual(send('ArrowDown'),['Shift',false]);
  assert.deepEqual(send('Tab',true),['Next',true]);
  assert.deepEqual(send(),['Shift',true]);
  assert.deepEqual(send(),['Language',true]);
});

test('a click on the step’s own select passes; Assign Orders and other controls are held',()=>{
  const {node,click}=fixture(at('choose-where'));
  const where=node('Where','[data-testid^="cd-where-"]');
  const assign=node('Assign','[data-testid="cd-assign"]');
  const tab=node('Other navigation','[data-testid="tab-order-status"]');
  assert.equal(click(where),false);
  assert.equal(click(assign),true);
  assert.equal(click(tab),true);
});

test('the same select is held on a step that does not ask for it (negative control)',()=>{
  const {node,click}=fixture(at('choose-shift')+3);
  assert.equal(click(node('Shift','[data-testid="cd-shift-idle-drv-05"]')),true);
});

test('on-road only reads: no step asks to edit, save, tick or assign',()=>{
  for (const step of onRoad.steps) {
    assert.equal(step.allow, undefined);
    for (const p of step.prompts) for (const key of ['text','textZh'])
      assert.doesNotMatch(p[key],/Save Changes|Edit Order|Assign now|Taylor Reed|儲存|編輯訂單/);
  }
  assert.ok(onRoad.steps.some(step => step.prompts.some(p => /10 minutes or less/.test(p.text))));
});
