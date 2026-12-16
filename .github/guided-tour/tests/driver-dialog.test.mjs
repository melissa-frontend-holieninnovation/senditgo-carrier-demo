import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {patchDriverName,patchExpressDispatch} from '../tools/lib/express-dispatch.mjs';

test('OM owns the transfer dialog, one order needs a deliberate choice', {skip:!process.env.CARRIER_BUNDLE},()=>{
  const main=patchDriverName(readFileSync(process.env.CARRIER_BUNDLE,'utf8'));
  const chunk=patchExpressDispatch(readFileSync(join(dirname(process.env.CARRIER_BUNDLE),'ExpressDispatchPage-BjpLzo3C.js'),'utf8'));
  assert.match(main,/om-change-driver/);
  assert.match(main,/Ze&&!Ws\?u.jsx\(w6e/);
  assert.match(main,/drv_sched_chg/);
  assert.ok(chunk.includes('ed-driver-dialog'));
  assert.ok(!chunk.includes('new Set([...b,...S])'));
  assert.ok(!chunk.includes('ed-map-'));
  assert.ok(chunk.includes('ed-pick-') && chunk.includes('ed-kept-'));
  assert.equal(patchDriverName(main),main);
});
