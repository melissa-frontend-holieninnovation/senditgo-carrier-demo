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

test('distance and time use the same driver identity without sharing units or aggregate rows',async()=>{
  const {driverBars}=await import('../tools/lib/insight-au.mjs');
  const rows=[
    {uid:'all',name:'All drivers',actualKm:1812,actualMin:12840},
    {uid:'a',name:'Chen',actualMin:75,expectedMin:60,actualKm:96.7,expectedKm:105.4},
    {uid:'b',name:'Dale',actualMin:0,expectedMin:null,actualKm:0,expectedKm:null},
    {uid:'c',name:'Ling',actualMin:null,expectedMin:60,actualKm:null,expectedKm:0}];
  for(const zh of [true,false]){
    const k=driverBars(rows,'km',zh), h=driverBars(rows,'hours',zh);
    assert.deepEqual(k.map(v=>[v.key,v.value,v.planned]),[['a',96.7,105.4],['b',0,null],['c',null,0]]);
    assert.deepEqual(h.map(v=>[v.key,v.value,v.planned]),[['a',1.25,1],['b',0,null],['c',null,1]]);
    assert.match(k[0].tip,zh?/Chen.*96.7 公里.*105.4 公里/:/Chen.*96.7 km.*105.4 km/);
    assert.equal(k[1].text,'0');
    assert.equal(k[2].text,zh?'尚無資料':'No data');
    assert.deepEqual(driverBars([],'km',zh),[]);
  }
  assert.throws(()=>driverBars(rows,'unexpected',false),/measure/);
});
test('both driver measures have their own bilingual, interactive cue',()=>{
  for(const [id,en,zh] of [['hoursWorked','Hours Worked','工作時數'],['distanceDriven','Distance Driven','行駛距離']]){
    const step=insight.steps.find(s=>s.advanceOn==='click'&&s.prompts[0].target==='insight-card-'+id);
    assert.ok(step,id);
    assert.ok(step.prompts[0].text.includes(en)&&step.prompts[0].textZh.includes(zh));
  }
});
test('weekly table and downloads use the chart precision for actual and planned measures',async()=>{
  const {driverBars,weeklyFigure}=await import('../tools/lib/insight-au.mjs');
  const rows=[{uid:'a',name:'A',actualMin:2127,expectedMin:2141,actualKm:292.1,expectedKm:102.3}];
  for (const [unit,actual,planned] of [['hours','35.45','35.68'],['km','292.1','102.3']]){
    const [bar]=driverBars(rows,unit,false);
    assert.equal(weeklyFigure(bar.value,unit),actual);
    assert.equal(bar.text,actual);
    assert.equal(weeklyFigure(bar.planned,unit),planned);
    assert.ok(bar.tip.includes(planned));
  }
});
