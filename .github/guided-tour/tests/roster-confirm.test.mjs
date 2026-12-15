import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchRosterConfirm, rosterWeek} from '../tools/lib/roster-confirm.mjs';

function fixture() {
  const state = new Map();
  const storage = {getItem:key=>state.get(key) ?? null, setItem:(key,v)=>state.set(key,v), removeItem:key=>state.delete(key)};
  const key='101@2026-11-09', seed={[key]:['drv-01']}, plan={[key]:['drv-02']};
  const make=(config={})=>rosterWeek({scope:'dispatcher:1:2026-11-09:all',seed,canEdit:true,
    capacity:()=>1,eligible:(id)=>['drv-01','drv-02'].includes(id),storage,...config});
  return {state,storage,key,seed,plan,make};
}
test('By shift saves only confirmed date and driver IDs in this practice tab',()=>{
  const {make,seed,plan}=fixture();
  assert.deepEqual(make().read(),seed);
  assert(make().confirm(plan));
  assert.deepEqual(make().read(),plan);
  for(const scope of ['planner:1:2026-11-09:all','dispatcher:2:2026-11-09:all','dispatcher:1:2026-11-16:all','dispatcher:1:2026-11-09:west'])
    assert.deepEqual(make({scope}).read(),seed);
  assert.deepEqual(seed,{'101@2026-11-09':['drv-01']});
  assert.deepEqual(make({canEdit:false}).read(),seed);
  assert.equal(make({canEdit:false}).confirm(plan),false);
  const updated={'101@2026-11-09':[]};
  assert.deepEqual(make({seed:updated}).read(),updated);
  assert.deepEqual(make({eligible:()=>false}).read(),seed);
});
test('Incomplete, ineligible, duplicate, over-capacity or unreadable saves cannot claim success',()=>{
  const {make,key,seed,plan,state}=fixture();
  for(const bad of [null,{}, {...plan,other:[]},{[key]:['drv-03']},{[key]:['drv-02','drv-02']},{[key]:['drv-01','drv-02']}])
    assert.equal(make().confirm(bad),false);
  assert.equal(state.size,0);
  assert.equal(make({storage:{setItem(){throw Error('quota')}}}).confirm(plan),false);
  assert.equal(make({storage:{setItem(){},getItem(){return null}}}).confirm(plan),false);
  assert(make().confirm(plan));
  const k=[...state.keys()][0];state.set(k,'broken');
  assert.deepEqual(make().read(),seed);
});
test('Unknown native sources must be reviewed',()=>assert.throws(()=>patchRosterConfirm('not the demo'),/roster/i));

// Optional offline upstream fixture. Evaluate only the pinned roster controller
// and eligibility functions, with React rendering replaced by an action probe.
const bundle=process.env.CARRIER_BUNDLE;
test('Native By shift Confirm survives a remount without touching By driver or creating a run',{skip:!bundle},()=>{
  const native=readFileSync(bundle,'utf8');
  assert.equal(createHash('sha256').update(native).digest('hex'),'df1dbc5241f244d2eec06f1ee09e23770789eef3305fc734f58079110eceacef');
  const patched=patchRosterConfirm(native);
  assert.equal(patchRosterConfirm(patched),patched);
  assert.throws(()=>patchRosterConfirm(native.replace('U({base:G})','U({base:q})')),/roster/i);
  const {storage,state:saved}=fixture(),week='2026-11-09';
  const world={regions:[{id:'west',fleetId:1,shiftIds:[101],operatingDays:[1]}],
    shifts:[{id:101,name:'West AM',fleetId:1,weekdays:[1],pool:{1:['drv-01']},status:'enabled',startTime:'07:00',endTime:'13:00',driverCap:1}],
    drivers:['drv-01','drv-02','drv-03'].map(uid=>({uid,name:uid,fleetId:1,active:uid!=='drv-03'})),leaves:[],runSheets:{48213:{id:48213}}};
  const frozen=structuredClone(world);
  const actor={role:'dispatcher',fleetId:1,world};
  const kt=Object.assign(fn=>fn(actor),{getState:()=>actor});
  const r_=Object.assign(()=>({weekStart:week,showWeekends:true}),{getState:()=>r_()});
  const key='101@'+week;
  function mount(source){
    const section=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i);return source.slice(i,j)};
    const controller=section('function RAe(){','return u.jsxs(oj,{"data-testid":"page-roster-shift"');
    const logic=(source===native?'':section('function rosterWeek(','function RAe(){'))+'const '+section('bPe=(e,t)=>','const TY=(e,t,n)=>');
    const state=[];let pointer=0;
    const m={useMemo:fn=>fn(),useRef:()=>({current:null}),useLayoutEffect:fn=>fn(),useState(initial){
      const i=pointer++;if(!(i in state))state[i]=initial;
      return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v}];
    }};
    const env={kt,r_,m,N_:fn=>fn({profile:{language:"en"}}),sessionStorage:storage,window:{setTimeout:fn=>fn()},cs:()=>{},Vs:()=>({done(){},danger:assert.fail}),
      Em:()=>[new URLSearchParams()],Dg:()=>({assignShifts:true}),r1:()=>[{date:week,day:1}],On:week,x2:x=>x,Sw:x=>x};
    const render=Function(...Object.keys(env),logic+controller+'return {draft:G,open:Ne,pick:ne,replace:fe,confirm:ot,status:Ce,available:Mt,blocked:at}}return RAe')(...Object.values(env));
    return ()=>{pointer=0;return render()};
  }
  for (const source of [native,patched]) {
    const render=mount(source);
    render().open(key,'drv-01');
    assert.deepEqual(render().available.map(d=>d.uid),['drv-02']);
    assert.deepEqual(render().blocked.map(d=>[d.uid,d.selectable,d.reason]),[['drv-03',false,'Not active in this Fleet']]);
    render().pick('drv-02');render().replace();
    assert.deepEqual(render().draft[key],['drv-02']);
    assert.deepEqual(mount(source)().draft[key],['drv-01'],'draft leaked before confirmation');
    render().confirm();assert.equal(render().status.kind,'confirmed');
    const restored=mount(source)().draft[key];
    assert.deepEqual(restored,[source===native?'drv-01':'drv-02']);
    assert.deepEqual(world,frozen);
    console.log(source===native?'Native confirmed change lost on reload':'Patched confirmed change restored',key,restored);
  }

  // A switch after opening Review must not overwrite the saved result.
  const pending=mount(patched);
  pending().open(key,'drv-02');pending().pick('drv-01');pending().replace();
  const confirm=pending().confirm;
  actor.role='viewer';
  assert.throws(confirm,/not confirmed/i);
  actor.role='dispatcher';
  assert.deepEqual(mount(patched)().draft[key],['drv-02']);
  // Exercise the injected reset branch, retaining unrelated sample data.
  const reset=patched.split('setScenario(n){')[1].split('tr.reset(n),')[0];
  const tab=Object.fromEntries(saved);tab.other='untouched';
  Object.defineProperty(tab,'removeItem',{value:k=>delete tab[k]});
  Function('sessionStorage',reset)(tab);
  assert.deepEqual(tab,{other:'untouched'});
});

test('saving eligible shifts skips the closed editor and both discard prompts',async()=>{
  const {roster}=await import('../src/tours/roster.js');
  const start=roster.steps.findIndex(s=>s.prompts[0].target==='roster-shifts-save');
  assert.ok(start>0);
  for(const s of roster.steps.slice(start,start+3))
    assert.match(s.skipWhen||'',/roster-panel-assign-shifts/);
  assert.equal(roster.steps[start+3].id,'driver-leave');
});

test('the roster explains the local check and the dispatcher’s own rest and travel checks', {skip:!bundle},()=>{
  const patched=patchRosterConfirm(readFileSync(bundle,'utf8'));
  for(const obsolete of ['The backend checks it again','rest, travel and working hours are checked','bulk confirm is not in the API'])
    assert.equal(patched.includes(obsolete),false,obsolete);
  for(const phrase of ['Check rest time, travel time and working hours','請確認休息時間、交通時間和工時','only in this tab','只會儲存在這個分頁'])
    assert.ok(patched.includes(phrase),phrase);
});

test('bulk Assign Shifts refuses new leave and hours conflicts per driver and keeps valid changes', {skip:!bundle},()=>{
  const patched=patchRosterConfirm(readFileSync(bundle,'utf8'));
  const section=(start,end)=>patched.slice(patched.indexOf(start),patched.indexOf(end,patched.indexOf(start)+1));
  const pool=section('function uPe(e){','const g2=');
  const eligibility=section('const TY=(e,t,n)=>','function MPe(');
  const env={
    ld:[3],Bg:(id,d)=>id+':'+d,SY:(driver,s,d)=>s.pool[d].includes(driver.uid),
    Xg:(uid,s)=>s.pool[3].includes(uid)?[3]:[],Nc:{3:'Wed'},sj:d=>d.name,
    EY:{'drv-03':{from:'08:00',to:'14:00'}},Fn:t=>t,
    r1:()=>[{day:3,date:'2026-11-11'}],A_:(leaves,uid,date)=>leaves.some(l=>l.uid===uid&&l.date===date),
  };
  const plan=Function(...Object.keys(env),eligibility+pool+';return uPe')(...Object.values(env));
  const drivers=['Liam','Emily','Olivia','Jack'].map((name,i)=>({uid:['drv-03','drv-08','drv-02','drv-01'][i],name,active:true}));
  const shift={id:101,name:'NSW AM',weekdays:[3],pool:{3:['drv-01']},startTime:'07:00',endTime:'13:00'};
  const ctx={drivers,shifts:[shift],choice:{'101:3':true},monday:'2026-11-09',days:{pattern:()=>[3]},runSheets:[],
    leaves:[{uid:'drv-08',date:'2026-11-11'},{uid:'drv-01',date:'2026-11-11'}]};
  for(const zh of [false,true]){
    const result=plan({...ctx,zh});
    assert.deepEqual(result.changing.map(r=>r.driver.name),['Olivia']);
    assert.deepEqual(result.refused.map(r=>r.driver.name),['Liam','Emily']);
    assert.match(result.refused[0].refusal,/08:00–14:00/);
    assert.match(result.refused[1].refusal,zh?/請假/:/on leave/);
    assert.equal(result.perDriver[3].refusal,undefined,'existing allocations stay intact');
    assert.equal(plan({...ctx,drivers:drivers.slice(0,2),zh}).changing.length,0);
  }
  assert.ok(patched.includes('leaves:t.leaves,zh:poolZh'));
});
