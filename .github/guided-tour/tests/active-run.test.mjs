import {test} from 'node:test';
import assert from 'node:assert/strict';
import {includeCollection,reconcileDrafts} from '../tools/lib/active-run.mjs';
import {optionalControl} from '../src/guard.js';
const delivery=(id,order)=>({kind:'delivery',id,orderIds:[order]});
const stops=[{kind:'warehouse',address:'Oakfield Depot',coordinate:{lat:1,lng:2}},delivery('48213-s1','a'),delivery('48213-s2','b'),delivery('n','c'),delivery('m','d')];
const orders=[{id:'c'},{id:'d'}];
test('Depot pickup is between the protected approach and both new deliveries',()=>{
 const result=includeCollection(stops,orders,{afterStopId:'48213-s2'},'48213-s2');
 assert.deepEqual(result.slice(0,3),stops.slice(0,3));
 assert.equal(result[3].kind,'pickup');
 assert.deepEqual(result[3].orderIds,['c','d']);
 assert.deepEqual(result.slice(4),stops.slice(3));
 assert.equal(stops.length,5);
 assert.throws(()=>includeCollection(stops,orders,{afterStopId:'n'},'48213-s2'));
 assert.equal(includeCollection(stops,orders,{},'48213-s3'),stops);
});
test('Review cannot resend a committed run or guess from an uncertain receipt',()=>{
 const draft={ids:['c'],to:'plan-48213'};
 const world={orders:{c:{runSheetId:48213},d:{}},runSheets:{48213:{id:48213,stops}}};
 const rows=[{draft,status:'check'},{draft:{ids:['d'],to:'plan-48214'},status:'draft'}];
 assert.deepEqual(reconcileDrafts(rows,world).map(r=>r.status),['confirmed','draft']);
 world.orders.c.runSheetId=48214;
 assert.equal(reconcileDrafts(rows,world)[0].status,'check');
 assert.equal(reconcileDrafts([{draft,status:'confirmed'}],world)[0].status,'check');
});
test('Exception draft inputs are usable without giving the guide submission rights',()=>{
 const can=key=>!!optionalControl('order-status',10,{closest:css=>css.includes('[data-testid="'+key+'"]')});
 for(const k of ['re-type','re-qty','re-add','re-comment'])assert(can(k),k);
 for(const k of ['re-submit','re-confirm'])assert(!can(k),k);
});

test('second assignment fails, reload retains one receipt and only the unconfirmed run retries',async()=>{
 const {submitDrafts}=await import('../tools/lib/active-run.mjs');
 let store=[['c',48213],['d',48214]].map(([id,n])=>({draft:{ids:[id],to:'plan-'+n},checked:true,status:'draft'}));
 const world={orders:{},runSheets:{}},sent=[],messages=[];
 const submit=()=>submitDrafts(reconcileDrafts(structuredClone(store),world),{
   validate:()=>null,send:async d=>{
     const id=d.ids[0],n=Number(d.to.slice(5));sent.push(id);
     if(sent.length===2)return {status:'failed',sentence:'Conflict'};
     world.orders[id]={runSheetId:n};
     world.runSheets[n]={id:n,stops:[delivery('n-'+n,id)]};
     return {status:'confirmed'};
   },write:rows=>{store=structuredClone(rows);return true},warn:s=>messages.push(s),readWorld:()=>world
 });
 await submit();
 assert.deepEqual(store.map(r=>r.status),['confirmed','draft']);
 assert.equal(messages.at(-1),'Conflict');
 await submit();await submit();
 assert.deepEqual(store.map(r=>r.status),['confirmed','confirmed']);
 assert.deepEqual(sent,['c','d','d']);
 assert.equal(messages.at(-1),'');
});

test('the held Carrier fixture stays read-only in Order Status and bulk actions',async()=>{
 const {heldReason}=await import('../tools/lib/active-edit.mjs');
 assert.match(heldReason('S0170029',false),/On hold/);
 assert.match(heldReason('S0170029',true),/暫停處理/);
 assert.equal(heldReason('S0170024',false),'');
 assert.equal(heldReason('S0170022',true),'');
});

test('neither order at the protected delivery can be removed or completed from the order menu',async()=>{
 const {blocksDispatch}=await import('../tools/lib/active-edit.mjs');
 const world={runSheets:{48213:{stops:[{id:'locked',orderIds:['a','b']},{id:'next',orderIds:['c']}]}}};
 for(const id of ['a','b','c','S0170029']){
   const order={id,runSheetId:48213};
   assert.equal(blocksDispatch(world,order,()=>({stopId:'locked'})),id!=='c');
   assert.equal(blocksDispatch(world,order,()=>null),id==='S0170029');
 }
});

test('A reload during calculation cannot claim another dispatcher’s later receipt',async()=>{
 const {submitDrafts,trackResume}=await import('../tools/lib/active-run.mjs');
 const draft={ids:['c'],to:'plan-48213',resumeKey:'c'};
 const rows=[{draft,status:'draft',checked:true}];
 const world={orders:{c:{runSheetId:48213}},runSheets:{48213:{id:48213,stops}}};
 let persisted;
 const resumed=trackResume(rows,draft,'sending');
 await submitDrafts(rows,{validate:()=>null,send:async()=>({status:'unknown',sentence:'Check'}),
   write:list=>{persisted??=structuredClone(list);return true},warn:()=>{}});
 for(const pending of [persisted,resumed]){
   const [restored]=reconcileDrafts(pending,world);
   assert.equal(restored.status,'draft');
   assert.equal(restored.checked,false);
 }
 assert.equal(rows[0].status,'check');
});

test('Scanned handover on the later run keeps stop 3 protected and collects before delivery',()=>{
 const order='S0170025';
 const route=[...stops.slice(0,3),delivery('48213-s3','x'),delivery('new',order)];
 const result=includeCollection(route,[{id:order}],{afterStopId:'48213-s3'},'48213-s3');
 assert.deepEqual(result.slice(0,4),route.slice(0,4));
 assert.equal(result[4].kind,'pickup');
 assert.deepEqual(result[4].orderIds,[order]);
 assert.equal(result[5].kind,'delivery');
 assert.equal(includeCollection(route,[{id:order}],{afterStopId:'48213-s3'},'48214-s3'),route);
});
