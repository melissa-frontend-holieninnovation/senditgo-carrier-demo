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
test('native weekly records and chart labels agree with the main table and CSV', async()=>{
  const {readFile}=await import('node:fs/promises');
  const native=await readFile(new URL('../../../assets/InsightPage-DkPcgQ7y.js',import.meta.url),'utf8');
  const patched=patchInsight(native);
  const formatters=patched.slice(patched.indexOf('const Nn='),patched.indexOf(',ne={title:"Driver Weekly Records"'));
  const figure=patched.slice(patched.indexOf('function weeklyFigure('),patched.indexOf(';function driverBars('));
  const [hours,km]=Function(figure+';'+formatters+';return [Nn,An]')();
  assert.deepEqual([2078,2127,0,null].map(hours),['34.63 hr','35.45 hr','0 hr',null]);
  assert.deepEqual([275,292.1,0,null].map(km),['275 km','292.1 km','0 km',null]);
  assert.ok(patched.includes(String.raw`C("([\\d,.]+) hr"`),'decimal hours must translate to 小時');
  assert.ok(patched.includes('Rt(Nn(t.expectedMin)),Rt(Nn(t.actualMin)),Rt(An(t.expectedKm)),Rt(An(t.actualKm))'));
  assert.ok(patched.includes('GPS gaps or time offline') && patched.includes('GPS 訊號中斷或裝置離線'));
});

test('only Find a card requests focus after a metric change', async()=>{
  const {readFile}=await import('node:fs/promises');
  const native=await readFile(new URL('../../../assets/InsightPage-DkPcgQ7y.js',import.meta.url),'utf8');
  const src=patchInsight(native);
  const handlers=src.slice(src.indexOf('searchHit=A.useRef(null)'),src.indexOf(',U=(R,_)=>r.set(rs(R,_))'));
  const search=src.match(/onChange:(\w+),notFoundContent:"No matching metrics"/)[1];
  const card=src.match(/week:r.week,values:v,selected:r.metric,onSelect:(\w+)/)[1];
  const ref={current:null},selected=[];
  const get=Function('A','r','Ra','const '+handlers+';return {card:'+card+',search:'+search+'}');
  const actions=get({useRef:()=>ref},{metric:'deliverySuccess',set:value=>selected.push(value)},key=>key);
  actions.card('hoursWorked');
  assert.equal(ref.current,null,'a delayed focus would steal Next from the driver-search step');
  actions.search('distanceDriven');
  assert.equal(ref.current,'distanceDriven');
  actions.card('hoursWorked');
  assert.equal(ref.current,null,'a direct selection cancels pending search focus');
  assert.deepEqual(selected,['hoursWorked','distanceDriven','hoursWorked']);
});

test('Insight registers only supported cards and parts, restoring them when the source flags change',async()=>{
  const {readFile}=await import('node:fs/promises');
  const src=await readFile(new URL('../../../assets/InsightPage-DkPcgQ7y.js',import.meta.url),'utf8');
  const registry=input=>{
    const bundle=patchInsight(input);
    const block=bundle.slice(bundle.indexOf('le=(e,t,n)=>({up:e'),bundle.indexOf(',vo=e=>Sn(e)'));
    return Function('const '+block+';return {go,xo,Sn}')();
  };
  const live=registry(src),ready=registry(src.replaceAll('unavailable:!0','unavailable:!1'));
  for(const id of ['speedCompliance','routeEvidence','costPerDelivery','totalCost']){
    assert.equal(live.xo(id),false,id);
    assert.equal(ready.xo(id),true,id);
  }
  for(const id of ['hoursWorked','distanceDriven','fuelEstimate','failedIncomplete'])assert.ok(live.xo(id),id);
  assert.deepEqual(live.go.get('failedIncomplete').parts.map(p=>p.id),['incomplete']);
  assert.ok(ready.go.get('failedIncomplete').parts.some(p=>p.id==='failed'));
  for(const tab of ['routing','delivery','cost'])assert.ok(live.Sn(tab).length);
});

test('unsupported Insight part links are normalised on both canonical and alias routes',async()=>{
  const {readFile}=await import('node:fs/promises');
  const src=patchInsight(await readFile(new URL('../../../assets/InsightPage-DkPcgQ7y.js',import.meta.url),'utf8'));
  const normalise=Function('xo','$o','Jt','_r',src.slice(src.indexOf('function Ma(e)'),src.indexOf('const Ra=e=>({tab:Jt(e)'))+';return Ma')(
    id=>id==='failedIncomplete',()=>({metric:'failedIncomplete',part:'failed'}),()=>'delivery',(_,part)=>part==='incomplete');
  for(const q of ['metric=failedDeliveries','metric=failedIncomplete&part=failed']){
    const params=normalise(new URLSearchParams(q+'&lang=zh-TW'));
    assert.equal(params.get('metric'),'failedIncomplete');
    assert.equal(params.get('lang'),'zh-TW');
    assert.equal(params.has('part'),false);
  }
  assert.equal(normalise(new URLSearchParams('metric=failedIncomplete&part=incomplete')),null);
});
