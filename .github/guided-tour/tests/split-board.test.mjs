import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {splitChanges,splitPolicy} from '../tools/lib/split-board.mjs';
import {patchExpressDispatch} from '../tools/lib/express-dispatch.mjs';

test('Split uses Order Management eligibility, protected insertion and deliberate scan choices',{skip:!process.env.CARRIER_BUNDLE},()=>{
  const raw=readFileSync(join(dirname(process.env.CARRIER_BUNDLE),'ExpressDispatchPage-BjpLzo3C.js'),'utf8');
  const code=patchExpressDispatch(raw);
  assert.equal(code.includes('Choose a driver who has not departed.'),false);
  for (const marker of ['splitSource(','splitChanges(','ed-scan-','ed-pick-from-map','ed-pick-to-map','ed-keep-stops','confirmLinkedChanges','ed-unknown','getAvailableShifts']) assert.ok(code.includes(marker),marker);
});

test('A scan decision belongs to one order and receiver and never carries over to a new driver',()=>{
  const world={orders:{a:{runSheetId:1},b:{runSheetId:2}},runSheets:{1:{planStartTime:1},2:{}}};
  const choices={a:{to:'Jack',again:false}};
  const moves=[{orderId:'a',to:'Jack'},{orderId:'b',to:'Jack'}];
  assert.deepEqual(splitPolicy(moves,world,choices),[{...moves[0],again:false}]);
  assert.equal(splitPolicy([{orderId:'a',to:'Olivia'}],world,choices)[0].again,undefined);
});

test('Respect saved drafts and protected stops across multiple senders to a moving driver',()=>{
  const world={orders:{a:{coordinate:[1,2]},b:{coordinate:[3,4]}},runSheets:{3:{planStartTime:1}}};
  const moves=['a','b'].map((id,i)=>({fromKey:'plan-'+(i+1),toKey:'plan-3',orderIds:[id]}));
  const access={
    stops:()=>['protected','next'],lock:()=>({stopId:'protected'}),conflict:()=>false,
    gaps:(stops,orders,lock)=>{
      assert.equal(lock,stops[0]);
      assert.deepEqual(orders,[world.orders.a,world.orders.b]);
      return ['after-protected','after-next'];
    },blocked:()=>({blockers:[]})
  };
  const prepare=override=>splitChanges(world,moves,'legs',()=>true,{...access,...override});
  const result=prepare({});
  for(const change of result){
    assert.equal(change.insertion,'after-next');
    assert.equal(change.route[change.toKey],'legs');
    assert.equal(change.route[change.fromKey],'legs');
  }
  assert.throws(()=>prepare({conflict:c=>c.fromKey==='plan-2'}),/draft/);
  assert.throws(()=>prepare({gaps:()=>[]}),/position/);
  assert.throws(()=>prepare({blocked:()=>({blockers:['permission']})}),/blocked/);
});
