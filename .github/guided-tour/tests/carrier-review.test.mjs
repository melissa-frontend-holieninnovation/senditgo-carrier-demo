import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as run from '../tools/lib/active-run.mjs';
import {runSheets} from '../src/tours/run-sheets.js';
import {readFileSync} from 'node:fs';
const sample=()=>({orders:{a:{id:'a',items:[{sid:1,quantity:2}],coordinate:[1,2],address:'One',statusId:2}},runSheets:{48213:{id:48213,driverUid:3,revision:2,stops:[{id:'s2',kind:'delivery',orderIds:['b']}]}},drivers:[{uid:3,active:true}]});
test('staging detects changes independently of a route revision or the original object identity',()=>{
 for(const change of [w=>w.orders.a.items[0].quantity--,w=>w.orders.a.address='Two',w=>w.runSheets[48213].driverUid=5,w=>w.runSheets[48213].stops.reverse().push({id:'new'}),w=>w.orders.a.runSheetId=48214,w=>w.drivers[0].active=false]){
  const w=sample(),d={ids:['a'],to:'plan-48213'};
  d.review=run.reviewStamp(w,d);
  assert.equal(run.staleReview(structuredClone(w),d,false),'');
  change(w);
  assert.ok(run.staleReview(w,d,false));assert.match(run.staleReview(w,d,true),/[一-龥]/);
  d.review=run.reviewStamp(w,d);assert.equal(run.staleReview(w,d,false),'');
 }
});
test('another dispatcher placing the same order does not turn an unsent draft into a personal success',()=>{
 const w=sample();w.orders.a.runSheetId=48213;w.runSheets[48213].stops[0].orderIds.push('a');
 assert.equal(run.reconcileDrafts([{draft:{ids:['a'],to:'plan-48213'},status:'draft'}],w)[0].status,'draft');
});
test('interrupted request holds for readback, later draft stays separate and successful run is never resent',async()=>{
 const w=sample(),a={ids:['a'],to:'plan-48213'},b={ids:['b'],to:'plan-48214'};
 let state=[a,b].map(draft=>({draft,status:'draft',checked:true})),calls=[],messages=[];
 const doIt=()=>run.submitDrafts(run.reconcileDrafts(state,w),{validate:()=>null,readWorld:()=>w,write:rows=>{state=structuredClone(rows);return true},warn:s=>messages.push(s),send:async d=>{calls.push(d.ids[0]);if(d.ids[0]==='a')throw Error('disconnected');return {status:'failed',sentence:'not sent'}}});
 await doIt();assert.deepEqual(calls,['a']);assert.ok(messages.at(-1));assert.deepEqual(state.map(x=>x.status),['check','draft']);
 w.orders.a.runSheetId=48213;w.runSheets[48213].stops[0].orderIds.push('a');await doIt();
 assert.deepEqual(calls,['a','b']);assert.deepEqual(state.map(x=>x.status),['confirmed','draft']);
});
test('review begins with run and route and includes no inactive reorder exercise',()=>{
 const guide=readFileSync(new URL('../src/tours/run-sheets.js',import.meta.url),'utf8');
 assert.doesNotMatch(guide,/Simulat|模擬|rs-reorder/i);
 assert.match(runSheets.steps[0].prompts[0].text,/48214.*route/i);
});
import * as edit from '../tools/lib/active-edit.mjs';
import {patchInsight} from '../tools/lib/insight-au.mjs';
test('manual completion and removal recheck current state, fleet, stop and distinct grants at confirmation',()=>{
 const w=sample(),grant=k=>k==='ord_comp_man', eligible=()=>null;
 const row=w.orders.a;row.fleetId=1;
 const can=()=>edit.canCloseOrder(w,'a',1,grant,'finish',eligible);
 assert.ok(can());assert.ok(!edit.canCloseOrder(w,'a',1,grant,'cancel',eligible));
 assert.ok(!edit.canCloseOrder(w,'a',2,grant,'finish',eligible));
 for(const status of [9,10,11,12,13,14,15,16]){row.statusId=status;assert.ok(!can())}
 row.statusId=8;row.pod={};assert.ok(!can());delete row.pod;
 row.runSheetId=48213;w.runSheets[48213].stops[0].orderIds=['a'];
 assert.ok(!edit.canCloseOrder(w,'a',1,grant,'finish',()=>({stopId:'s2'})));
});
test('Insight keyword selection must bring the card into view even on a repeated or cross-tab search',()=>{
 assert.match(String(patchInsight),/focusMetric/);
});
test('a missing map leaves the placement controls in the Order Management column and the honest error visible',()=>{
 const code=String(run.patchRun);assert.match(code,/om-map-col/);
 assert.doesNotMatch(code,/data-map-state|webgl2|ZTe\(/);
});
test('a resumed draft is marked as sent only at submission and survives a known failure',()=>{
 const a={ids:['a'],to:'plan-48213',resumeKey:'a'};
 const rows=[{draft:{ids:['z'],to:'plan-48214'},status:'confirmed'},{draft:a,status:'draft'}];
 const wait=run.trackResume(rows,a,'check');
 assert.deepEqual(wait.map(r=>r.status),['confirmed','check']);
 assert.deepEqual(run.trackResume(wait,a,'draft').map(r=>r.status),['confirmed','draft']);
 assert.deepEqual(run.trackResume(rows,{...a,resumeKey:'z'},'check').map(r=>r.status),['confirmed','draft']);
});
test('address placement reads eligible route gaps without pins, old builds still fail closed',()=>{
 const om=readFileSync(new URL('../tools/lib/om-au.mjs',import.meta.url),'utf8'),guard=readFileSync(new URL('../src/assignment.js',import.meta.url),'utf8');
 assert.match(om,/om-position-by-address/);assert.match(om,/e.gaps.map/);
 assert.match(guard,/data-native-placement/);assert.match(guard,/mapBlock\(doc.querySelector\(failedMap\)/);
});
import * as guideEngine from '../src/engine.js';
test('Back from stop items, a second run or the exception restores a reachable run summary',()=>{
 const steps=runSheets.steps;
 for(const [from,to,run] of [[4,1,48214],[7,1,48214],[11,7,48213]]) {
   const dest=guideEngine.runOverview(steps,from-1);
   assert.equal(dest,to-1);
   assert.equal(steps[dest].route,'/run-management/run-sheets/'+run);
   assert.equal(steps[dest].prompts[0].target,'rs-read-first');
 }
 assert.equal(guideEngine.runOverview(steps,0),null);
 assert.equal(guideEngine.runOverview([{prompts:[]},{prompts:[]}],1),null);
});
test('Assign now clears only the confirmed orders from the current selection',()=>{
 for (const status of ['unknown','failed','confirmed']) {
   const selected=new Set(['a','b','other']);
   run.clearAssigned(status,['a','b'],id=>selected.delete(id));
   assert.deepEqual([...selected],status==='confirmed'?['other']:['a','b','other']);
 }
});
