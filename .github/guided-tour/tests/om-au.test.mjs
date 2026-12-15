import {test} from 'node:test';
import assert from 'node:assert/strict';
import {patchOM, scanChoice, needsScanReview, patchPreview} from '../tools/lib/om-au.mjs';

test('Review only the scanned order selected for handover. Keep does not remove other orders.',()=>{
  const draft={from:'plan-48214',to:'plan-48213',ids:['S0170024','S0170025'],gap:{afterStopId:'stop-1'}};
  assert.equal(needsScanReview(draft), true);
  const kept=scanChoice(draft,false);
  assert.deepEqual(kept.ids,['S0170024']);
  assert.equal(kept.to,draft.to);
  assert.equal(kept.gap,undefined);
  assert.equal(needsScanReview(kept),false);
  const override=scanChoice(draft,true);
  assert.equal(needsScanReview(override),false);
  assert.deepEqual(override.ids,draft.ids);
  assert.equal(needsScanReview(draft),true);
  assert.equal(scanChoice({...draft,ids:['S0170025']},false),null);
  assert.equal(needsScanReview({...draft,from:undefined}),false);
});

test('Do not relabel a preview as an assignment or change handler and test identifiers',()=>{
  const original='e.simulate(id);"om-sequence-simulate";"Simulate";"Simulated results no longer apply";"Simulate Again"';
  assert.equal(patchPreview(original),'e.simulate(id);"om-sequence-simulate";"Preview route";"Route preview out of date";"Refresh preview"');
  assert.throws(()=>patchOM(''), /OM source drift/);
});
