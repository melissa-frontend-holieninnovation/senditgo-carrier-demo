import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activeOrderEdit, attachActiveAck, orderNotice, refreshActiveRoute, patchActiveEdit} from '../tools/lib/active-edit.mjs';

function example(){
  const order={id:'S0170022',fleetId:1,statusId:8,runSheetId:48213};
  const sheet={id:48213,fleetId:1,planStartTime:'08:02',stops:[
    {id:'depot',kind:'warehouse',orderIds:[],actualArrival:'08:02',plannedArrival:'08:00'},
    {id:'past',kind:'delivery',orderIds:['S0170044'],actualArrival:'09:05',plannedArrival:'09:00'},
    {id:'next',kind:'delivery',orderIds:['S0170019'],plannedArrival:'10:20',liveEta:'10:46'},
    {id:'later',kind:'delivery',orderIds:[order.id],plannedArrival:'10:40',liveEta:'11:06',driverEta:'11:03'},
    {id:'return',kind:'warehouse',orderIds:[],plannedArrival:'11:10'}
  ]};
  const world={groups:[],locks:{runSheets:{}},runSheets:{48213:sheet}};
  const actor={role:'dispatcher',fleetId:1};
  const check=()=>activeOrderEdit(world,order,actor,()=>false,()=>({stopId:'next'}));
  return {order,sheet,world,actor,check};
}
test('Active run: a later delivery can change without reopening items or an earlier stop',()=>{
  const {actor,check,sheet}=example();
  assert.deepEqual(check(),{visible:true,reason:'',addressReason:''});
  actor.role='admin'; assert.equal(check().reason,'');
  sheet.stops[3].orderIds.push('S0170021');
  assert.equal(check().reason,''); assert.match(check().addressReason,/multiple orders/);
});
test('Active run: recheck role, fleet, stop, lock, pending edits, custody and closure',()=>{
  for(const change of [
    x=>x.actor.role='viewer',x=>x.actor.role='planner',x=>x.actor.fleetId=2,
    x=>x.sheet.fleetId=2,x=>x.sheet.planEndTime='11:00',x=>x.sheet.isDeleted=true,
    x=>x.sheet.planStartTime=null,x=>x.order.pod={},x=>x.order.isGhost=true,
    x=>x.order.rescheduled=true,x=>x.order.statusId=11,x=>x.order.statusId=4,
    x=>x.sheet.stops[3].actualArrival='11:00',x=>x.sheet.stops[3].id='next',
    x=>x.sheet.stops[3].orderIds=[],x=>x.world.locks.runSheets['plan-48213']={holder:'other'},
    x=>x.world.groups.push({rows:[{key:'plan-48213',status:'calculating'}]})
  ]){
    const x=example();change(x);assert.ok(x.check().reason,String(change));
  }
  const {world,order,actor}=example();
  assert.ok(activeOrderEdit(world,order,actor,()=>true,()=>null).reason);
});
test('Address change preserves plan, history and protected approach before the edited stop',()=>{
  const {sheet}=example();
  const original=structuredClone(sheet.stops.slice(0,3));
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const time=m=>[Math.floor(m/60),m%60].map(k=>String(k).padStart(2,'0')).join(':');
  const route={geometry:{kind:'waypoints'},distanceKm:31,legMinutes:[10,15,22,20]};
  refreshActiveRoute(sheet,sheet.stops[3],route,minutes,time,3);
  assert.deepEqual(sheet.stops.slice(0,3),original);
  assert.equal(sheet.stops[3].plannedArrival,'10:45');
  assert.equal(sheet.stops[3].liveEta,'11:11');
  assert.equal(sheet.stops[3].driverEta,undefined);
  assert.equal(sheet.stops[4].plannedArrival,'11:08');
  assert.equal(sheet.stops[4].liveEta,'11:34');
  assert.equal(sheet.distanceKm,31);
});
test('Active edit adapter rejects unknown bundles rather than disabling checks',()=>{
  assert.throws(()=>patchActiveEdit('not the demo'),/active edit/i);
});
test('active edits forward acknowledgements to the native demo owner without manufacturing a pickup',()=>{
 const src='get kernel(){return{world:()=>this.worldState,mutate:t=>this.mutate(t),cfg:this.cfg}}';
 const patched=attachActiveAck(src);
 const owner=Function('return ({'+patched+'})')();
 const sent=[];
 owner.scheduleAppAck=ids=>sent.push(ids);
 owner.kernel.scheduleAppAck([48213]);
 assert.deepEqual(sent,[[48213]]);
 assert.throws(()=>attachActiveAck(src+src),/source drift/);
});

test('Order Status storage errors suppress success and its actions, preserving other pages',()=>{
  const order='/senditgo-carrier-demo/run-management/order-status/S0170022/';
  const notify=(...args)=>args;
  const options={key:'saved'};
  assert.deepEqual(orderNotice(notify,order,'Quota exceeded','Saved',options),['warning','Quota exceeded']);
  assert.deepEqual(orderNotice(notify,order,null,'Saved',options),['done','Saved',options]);
  assert.deepEqual(orderNotice(notify,'/profile','Quota exceeded','Copied',options),['done','Copied',options]);
});
