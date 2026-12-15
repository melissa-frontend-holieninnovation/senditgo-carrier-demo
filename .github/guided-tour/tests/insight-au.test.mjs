import test from 'node:test';
import assert from 'node:assert/strict';
import { driverHours, patchInsight } from '../tools/lib/insight-au.mjs';
import { insight } from '../src/tours/insight.js';

test('hours are per driver; zero, partial hours and unreported time remain distinct', () => {
  const rows = [{uid:'one',name:'A Chan',actualMin:75,expectedMin:90},
    {uid:'two',name:'B Chan',actualMin:0,expectedMin:null},
    {uid:'three',name:'C Wu',actualMin:null,expectedMin:60}];
  const out = driverHours(rows,false);
  assert.deepEqual(out.map(r=>[r.key,r.value,r.planned]),[['one',1.25,1.5],['two',0,null],['three',null,1]]);
  assert.match(out[0].tip,/A Chan.*1.25.*1.5/);
  assert.match(driverHours(rows,true)[2].tip,/尚無資料/);
  assert.deepEqual(driverHours([],true),[]);
});
test('reject unknown Insight bundles rather than silently drifting',()=>{
  assert.throws(()=>patchInsight('unrelated'),/Insight/);
});
test('the bilingual Insight tour teaches visible controls only and distinguishes missing records',()=>{
  const text=JSON.stringify(insight);
  assert.doesNotMatch(text,/Route Evidence|路線證據|20 metrics|20 項|fleet total|車隊合計/);
  for (const term of ['Fuel Estimate','燃料費用估算','offline','離線','daily','每日']) assert.ok(text.includes(term),term);
});
