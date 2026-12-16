import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sourceIssue} from '../tools/lib/replan-orders.mjs';
import {needsScanReview,scanChoice} from '../tools/lib/om-au.mjs';

test('On-route source checks the actual order stop and never treats a missing ETA as safe',()=>{
  const order={id:'moving',statusId:8};
  const stop={kind:'delivery',orderIds:['moving'],liveEta:'10:49'};
  const run={stops:[{kind:'warehouse'},{kind:'delivery',orderIds:['other']},stop]};
  const issue=()=>sourceIssue(run,order,true,Boolean,
    sheet=>sheet.stops[1].liveEta<'10:50',en=>en);
  assert.match(issue(),/Locked/);
  stop.liveEta='10:50';
  assert.equal(issue(),'');
  stop.liveEta='';
  assert.match(issue(),/ETA/);
  stop.liveEta='11:00';
  stop.actualArrival='10:39';
  assert.match(issue(),/reached/);
  delete stop.actualArrival;
  order.pod={};
  assert.ok(issue());
  delete order.pod;
  for(const status of [4,5,6,7,9,11,16]){order.statusId=status;assert.ok(issue())}
});
test('An on-route draft must record a deliberate scan decision and reset on another receiver',()=>{
  const draft={from:'plan-48213',to:'plan-48211',ids:['S0170022'],scanned:true};
  assert.ok(needsScanReview(draft));
  for(const again of [true,false]){
    const reviewed=scanChoice(draft,true,again);
    assert.equal(reviewed.scanAgain,again);
    assert.equal(needsScanReview(reviewed),false);
    assert.ok(needsScanReview({...reviewed,to:'plan-48212',scanOverride:false}));
  }
  assert.equal(draft.scanAgain,undefined);
});
