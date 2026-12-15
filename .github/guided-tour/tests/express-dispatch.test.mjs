import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {canArrangeHandover,patchExpressDispatch} from '../tools/lib/express-dispatch.mjs';
import {openRunExample} from '../tools/lib/om-au.mjs';

test('Direct OM link selects the matching sheet only for the intended fleet and example',()=>{
  const chosen=[];
  const store={getState:()=>({fleetId:1,world:{runSheets:{48214:{fleetId:1}}}}),setState:x=>chosen.push(x)};
  const root='https://example.test/run-management/order-management/';
  const link='?run=48213&view=list&sheet=48214';
  for (const suffix of ['',link+'&tour=on-road',link+'&mode=current',link.replace('48214','48211')])
    openRunExample(new URL(root+suffix),store);
  openRunExample(new URL(root.replace('order-management','express-dispatch')+link),store);
  openRunExample(new URL(root+link),store);
  openRunExample(new URL(root+'?run=48213&view=map'),store);
  assert.deepEqual(chosen,[{omView:'list',selectedKey:'plan-48214'},{omView:'map'}]);
});

test('Express dispatch has one explicit move, no summary, and preserves refusal paths',
  {skip:!process.env.CARRIER_BUNDLE},()=>{
    const input=readFileSync(join(dirname(process.env.CARRIER_BUNDLE),'ExpressDispatchPage-BjpLzo3C.js'),'utf8');
    const out=patchExpressDispatch(input);
    assert.equal(out,patchExpressDispatch(out));
    assert(out.includes('inert:ce?'));
    assert.doesNotMatch(out,/Express Dispatch|Assign selected Orders/);
    assert.doesNotMatch(out,/Review Moves|ed-review|ed-summary|ed-back/);
    assert.match(out,/onClick:\(\)=>void Ne\(\),testId:"ed-move"/);
    for(const check of ['drv_sched_chg','se.length>1','ed-failed','ed-unknown','if(re())','getAvailableShifts','ed-check-status'])
      assert(out.includes(check));
    assert.throws(()=>patchExpressDispatch(input.replace('Review Moves','Drift')),/drift/);
  });

test('Only an eligible scanned order can start a separate handover',()=>{
  const order={id:'S0170025',runSheetId:48214,statusId:3};
  const reason='Scanned at the Warehouse. Stays with Sophie Taylor.';
  const allow=()=>true;
  assert(canArrangeHandover(order,reason,48214,allow));
  for (const denied of ['drv_sched_chg','ord_mgt_ls','ord_mgt_replace_ord'])
    assert(!canArrangeHandover(order,reason,48214,key=>key!==denied));
  for (const blocked of [{id:'S0170029'},{runSheetId:48213},{statusId:4}])
    assert(!canArrangeHandover({...order,...blocked},reason,48214,allow));
  for (const blocked of ['On hold.','On the road.','A scan issue needs checking.'])
    assert(!canArrangeHandover(order,blocked,48214,allow));
});
