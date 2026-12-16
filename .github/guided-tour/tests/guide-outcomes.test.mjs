import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tours} from '../src/tours/index.js';

const tour = id => tours.find(t=>t.id===id);
const cue = (id, num) => tour(id).steps[num-1].prompts[0];
const both = (id, num, en, zh) => {
  const prompt = cue(id,num);
  assert.match(prompt.text,en);
  assert.match(prompt.textZh,zh);
};

test('OM guides distinguish new assignments from transfers, delayed delivery and earlier results',()=>{
  const id='order-management';
  both(id,2,/on the road/i,/已出車/);
  both(id,7,/saved drafts/i,/已儲存的草稿/);
  assert.equal(tour(id).steps[10].practiceTask,'transfer');
  assert.equal(cue(id,11).target,'stop-actions-48214-s2');
  // design v4: moving ticked Orders to another driver is Replan Orders.
  both(id,11,/ticked Orders.*Replan Orders.*Remove Order/,/已勾選的訂單.*重新安排訂單.*移除訂單/);
  assert.doesNotMatch(JSON.stringify(cue(id,11)),/S0170025|Cancel Order/);
  // No Select Orders mode on the map (stop-card ticks instead), and Reorder Stops on the map leaves through Cancel.
  assert.doesNotMatch(JSON.stringify(tour(id)),/om-map-select-toggle|om-select-all|\*\*Select Orders\*\*/);
  assert.equal(tour(id).steps.at(-1).prompts[0].label,'Cancel', 'the map reorder dock leaves through Cancel');
});

test('informational tour steps must not ask for a blocked action',()=>{
  for(const [id,n,en,zh] of [
    ['dispatcher-day',7,/expand or collapse/i,/展開或收合/],
    ['dispatcher-day',11,/click a stage/i,/選擇.*來篩選/],
    ['roster',3,/show or hide/i,/顯示或隱藏/],
    ['insight',4,/use Tab/i,/按 Tab/],
    ['insight',6,/select a day/i,/點選某天/],
    ['insight',8,/switch between/i,/切換/],
    ['order-status',6,/^Change the recipient/i,/^修改收件人/],
    ['order-status',10,/^Choose /i,/^選擇/],
    ['run-sheets',4,/Use \*\*Open/i,/請選擇/],
  ]) {
    const step=tour(id).steps[n-1];
    assert.equal(step.advanceOn,'next');
    assert.doesNotMatch(step.prompts[0].text,en);
    assert.doesNotMatch(step.prompts[0].textZh,zh);
  }
  both('insight',5,/After the tour/i,/導覽結束後/);
  both('roster-auto-assign',5,/imagine|suppose/i,/假設/);
  both('order-status',15,/proof of delivery/i,/簽收證明/);
});
