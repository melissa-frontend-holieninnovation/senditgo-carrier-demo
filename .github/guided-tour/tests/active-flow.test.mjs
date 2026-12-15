import test from 'node:test';
import assert from 'node:assert/strict';
import {tours} from '../src/tours/index.js';
import {optionalControl} from '../src/guard.js';
import {readAssignment} from '../src/assignment.js';
import * as om from '../tools/lib/om-au.mjs';
test('active run: use a real in-transit order, cancel safely, distinguish adding and changing driver',()=>{
 const g=tours.find(t=>t.id==='on-road');
 assert(g); assert.equal(g.steps[0].route,'/run-management/order-status/S0170022');
 assert.deepEqual(g.steps.filter(s=>s.advanceOn==='click').map(s=>s.prompts[0].target),['os-edit-order','os-edit-cancel','tab-order-management','rail-left-open']);
 assert.ok(g.steps.some(s=>s.practiceTask==='transfer'));
 for(const code of ['text','textZh']) {
  const all=g.steps.flatMap(s=>s.prompts.map(p=>p[code])).join(' ');
  for (const name of ['48213','Liam','Assign','Change Driver'])assert.ok(all.includes(name),name);
  assert.doesNotMatch(all,/Simulat|模擬/);
 }
 assert(tours.find(t=>t.id==='order-management').steps.some(s=>s.relatedTour==='on-road'));
});
test('active add and transfer both require pickup guidance, not a guessed receipt',()=>{
 for(const from of [undefined,'plan-48214']){
   const text=om.activeHandover({runSheet:{id:48213}},from,()=>true,(en,tw)=>en);
   assert.match(text,/collect|handover/i);
   assert.match(text,/not confirm/i);
 }
 assert.equal(om.activeHandover({},null,()=>false,a=>a),'');
});
test('batch draft shows the selected order IDs and the pending pickup action',()=>{
 const data={'.om-placement-context':'2 orders · Unallocated Orders','[data-testid="om-selected-orders"]':'S0170061, S0170062','[data-testid="om-handover-notice"]':'On route'};
 const actual=readAssignment({querySelector:k=>data[k]?{textContent:data[k]}:null});
 assert.match(actual.order,/S0170061.*S0170062/);
});
test('receipts identify selected orders, run, and separate pickup from assignment',()=>{
 const input={kind:'add',orderIds:['S0170061','S0170062']};
 assert.match(om.assignmentReceipt(input,[{runSheetId:48213}],false,true),/S0170061.*S0170062.*48213.*pickup/i);
 assert.doesNotMatch(om.assignmentReceipt(input,[{runSheetId:48214}],false,false),/pickup/i);
});

test('A translated pending draft keeps its order identity and selected address',()=>{
 const labels={'.om-placement-context':'S0170061 · 未分配訂單','[data-testid="om-position-by-address"] option:checked:not(:disabled)':'位置 1 · 甲之後、乙之前'};
 const draft=readAssignment({querySelector:k=>labels[k]?{textContent:labels[k]}:null},true);
 assert.equal(draft.order,'S0170061');
 assert.equal(draft.detail,'位置 1 · 甲之後、乙之前');
});
