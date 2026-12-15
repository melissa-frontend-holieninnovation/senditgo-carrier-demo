import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchOM} from '../tools/lib/om-au.mjs';
import {includeCollection} from '../tools/lib/active-run.mjs';

// Execute the pinned native serializer, restore, subscription, commit and
// applyRow functions. Each tab has its own kernel but the same storage.
const file=process.env.CARRIER_BUNDLE;
const native=file&&readFileSync(file,'utf8');
if(file)assert.equal(createHash('sha256').update(native).digest('hex'),'df1dbc5241f244d2eec06f1ee09e23770789eef3305fc734f58079110eceacef');
const source=file&&patchOM(native);
const cases=(label,fn)=>test(label,{skip:!file},fn);
const key='sg-public-au-v1:operations:v1:approach-2';
function storage(){
 const values=new Map(),ops=[];
 let queue=Promise.resolve();
 return {ops,getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k),
  setItem(k,v){values.set(k,v);if(k===key)ops.push(JSON.parse(v))},
  read(){return JSON.parse(values.get(key))},
  locks:{request(name,fn){assert.equal(name,key);return queue=queue.then(fn)}}};
}
function tab(localStorage){
 const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,a);return source.slice(i,j)};
 const logic=slice('function carrierRunStart(','class bx extends Error');
 const methods=slice('applyRow(t,n,r){var y;const o=n.calculated','async previewReorder(t,n)');
 const init=slice('tr.subscribe(e=>{kt.setState','kt.subscribe((p,v)=>{if(p.unconfirmed');
 const stop=(id,kind='delivery')=>({id,kind,orderIds:[]});
 const run=id=>({id,driverUid:id,revision:1,planStartTime:'08:00',appAck:'pending',stops:[stop('depot','warehouse'),stop(id+'-s1'),stop(id+'-s2'),stop(id+'-s3')]});
 const world={drivers:[{uid:48213},{uid:48214}],fleets:[{id:1}],orders:{},groups:[],runSheets:{48213:run(48213),48214:run(48214)},nextRunSheetId:48215,receipts:[],regions:[],shifts:[],leaves:[]};
 for(const id of ['a','b'])world.orders[id]={id,mobile:'',fleetId:1,statusId:2,history:[],items:[]};
 const state={};
 const env={localStorage,globalThis:{navigator:{locks:localStorage.locks}},sessionStorage:storage(),URLSearchParams,
  document:{documentElement:{lang:'en'}},location:{search:'?run=48213'},window:{},world,
  eK:'regions',tK:'shifts',nK:'leaves',vL:'trays',u$:'pending',G$e:()=>'',Bq:x=>x,V3:x=>x,
  kt:{setState:x=>Object.assign(state,x)},lr:(code,message)=>({ok:false,error:{code,message}}),
  Gi:{ok:true},qa:'QA',On:'2026-11-09',Ro:'10:40',Aa:()=>'',Rr:key=>Number(key.slice(5)),ss:()=>null,eL:()=>null,Kw:()=>null};
 const tr=Function(...Object.keys(env),logic+`
 class Tab{
  constructor(){this.cfg={};this.worldState=world;this.kernel={world:()=>this.worldState,mutate:f=>this.mutate(f)}}
  getWorld(){return this.worldState}
  subscribe(f){this.notify=f}
  loadRegions(){this.mutate(()=>{})}
  loadShiftEdits(){this.mutate(()=>{})}
  loadLeaves(){this.mutate(()=>{})}
  mutate(f){f(this.worldState);if(!this.held)this.notify(this.worldState)}
  async latency(){}
  ${methods}
 }
 const tr=new Tab(); ${init}}return tr;`)(...Object.values(env));
 return {tr,state,world,async add(id,target=48213){
  const run=world.runSheets[target],stops=includeCollection([...run.stops,stop('deliver-'+id)].map(s=>s.id==='deliver-'+id?{...s,orderIds:[id]}:s),[{id}],{afterStopId:target+'-s2'},target+'-s2');
  const row={key:'plan-'+target,status:'calculated',resultId:1,addOrders:[id],reassignIn:[],rescheduleOrders:[],cancelOrders:[],calculated:{stops}};
  world.groups=[{groupId:1,rows:[row]}];
  return tr.assign(1);
 }};
}
const pickup=w=>w.runSheets[48213].stops.some(s=>s.id==='48213-collect-a');
cases('An older tab or late application sync cannot erase a confirmed pickup',async()=>{
 const db=storage(),first=tab(db),old=tab(db);
 assert.ok((await first.add('a')).ok);
 assert.ok(pickup(db.read()));
 old.tr.mutate(w=>{w.runSheets[48213].appAck='synced'});
 assert.ok(pickup(db.read()),'a stale emit erased the confirmed pickup');
 const reopened=tab(db);
 assert.equal(reopened.world.orders.a.runSheetId,48213);
 assert.ok(pickup(reopened.world));
 assert.ok(db.ops.every(pickup),'loading saved shifts must not temporarily publish the seed over a saved run');
});
cases('Competing commits for one order cannot both succeed',async()=>{
 const db=storage(),a=tab(db),b=tab(db);
 const results=await Promise.all([a.add('a'),b.add('a',48214)]);
 assert.equal(results.filter(x=>x.ok).length,1);
 assert.ok(pickup(db.read()));
 assert.equal(db.read().orders.a.history.length,1);
});
cases('Independent drivers keep both deliveries after concurrent saves',async()=>{
 const db=storage(),a=tab(db),b=tab(db);
 const results=await Promise.all([a.add('a'),b.add('b',48214)]);
 assert.ok(results.every(x=>x.ok));
 const reopened=tab(db);
 assert.equal(reopened.world.orders.a.runSheetId,48213);
 assert.equal(reopened.world.orders.b.runSheetId,48214);
 assert.ok(pickup(reopened.world));
});
cases('A new order in a stale preview cannot overwrite a newer sequence for the same driver',async()=>{
 const db=storage(),a=tab(db),b=tab(db);
 assert.ok((await a.add('a')).ok);
 const other=await b.add('b');
 assert.equal(other.ok,false);
 assert.match(other.error.message,/another tab/);
 assert.ok(pickup(db.read()));
 assert.equal(db.read().orders.b.runSheetId,undefined);
});
cases('A lost confirmation keeps the pickup committed before the other tab can send',async()=>{
 const db=storage(),a=tab(db),b=tab(db);
 a.tr.cfg.unknownNextAssign=true;
 const [lost,blocked]=await Promise.all([a.add('a'),b.add('a',48214)]);
 assert.equal(lost.unknown,true);
 assert.equal(blocked.ok,false);
 assert.ok(pickup(db.read()));
 assert.equal(tab(db).world.orders.a.history.length,1);
});
cases('A changed address prevents applying a stale preview even without Web Locks',async()=>{
 const db=storage();delete db.locks;
 const a=tab(db),b=tab(db);
 b.tr.mutate(w=>{w.orders.a.address='Changed address'});
 assert.equal((await a.add('a')).ok,false);
 assert.equal(db.read().orders.a.address,'Changed address');
 assert.equal(db.read().orders.a.runSheetId,undefined);
});
cases('The native map requests WebGL2 on its actual renderer',()=>{
 assert.ok(source.includes('u.jsx(UTe,{ref:j,mapboxAccessToken:hX,useWebGL2:true,mapStyle:V,'));
});
cases('Missing or denied Web Locks leave the draft unassigned',async()=>{
 for(const locks of [undefined,{request:async()=>{throw Error('denied')}}]){
  const db=storage();db.locks=locks;
  const a=tab(db),result=await a.add('a');
  assert.equal(result.ok,false);
  assert.match(result.error.message,/Web Locks/);
  assert.equal(a.world.orders.a.runSheetId,undefined);
  assert.equal(a.world.groups.length,1);
  assert.equal(db.ops.length,0);
 }
});
cases('A dropped reply cannot combine an unseen assignment with an older synced app state',()=>{
 const start=source.indexOf('function reconcileDrafts('),end=source.indexOf('function operationStore(',start);
 assert.ok(start>0&&end>start);
 const row={draft:{to:'plan-48213',ids:['a']},label:'Liam',status:'check'};
 const render=Function('tr','m','u','sessionStorage','location','z8','carrierActive',source.slice(start,end)+';return useRunDrafts')(
  {getWorld:()=>({orders:{a:{runSheetId:48213}},runSheets:{48213:{id:48213,stops:[{kind:'delivery',orderIds:['a']}]}}})},
  {useState:v=>[v],useRef:()=>({})},{jsx:(_,p)=>p,jsxs:(_,p)=>p},
  {getItem:()=>JSON.stringify([row])},{search:'?lang=en'},'test',true);
 const view=JSON.stringify(render({orders:{a:{}},runSheets:{48213:{id:48213,stops:[],appAck:'synced'}}},1).review);
 assert.match(view,/Check assignment status/);
 assert.doesNotMatch(view,/App synced/);
});

cases('List and Map distinguish a planned pickup from a duplicate delivery',()=>{
 const start=source.indexOf('function carrierStopLabel(');
 assert.ok(start>0);
 const label=Function('location',source.slice(start,source.indexOf(';function includeCollection(',start))+';return carrierStopLabel');
 const pickup={kind:'pickup',id:'48213-collect-c'};
 for(const [lang,prefix] of [['en','Pickup'],['zh-TW','取貨']]){
  const format=label({search:'?lang='+lang});
  assert.equal(format(pickup,'Oakfield'),prefix+' · Oakfield');
  assert.equal(format({kind:'delivery',id:'d'},'Oakfield'),'Oakfield');
 }
 assert.ok(source.includes('carrierStopLabel(ne,ne.address)'));
 assert.ok(source.includes('carrierStopLabel(e,oe)'));
});

cases('Route recommendation applies to the selected orders and the insertion address appears only once',()=>{
 assert.ok(!source.includes('Stop 1 complete · Stop 2 protected.'));
 assert.ok(source.includes('Pickup at Oakfield Depot'));
 assert.ok(source.includes('Only selected orders'));
 assert.ok(source.includes('只指派已選訂單'));
 assert.ok(source.includes('t.gap&&(r||t.from)&&u.jsx("p",{className:"om-placement-position"'));
 assert.ok(!source.includes('children:[u.jsx(d6,{$color:'));
});

cases('Placement reuses the native route cards with independent estimates and a single draft mode',()=>{
 const start=source.indexOf('function placementTiles('),end=source.indexOf(';function $8e(',start);
 assert.ok(start>0&&end>start);
 assert.ok(source.includes('placementTiles(e,say)'));
 assert.ok(!source.includes('name:"route-policy"'));
 const element=(component,props)=>({component,...props});
 const render=new Function('u','y7','j6e','O6e','l7',source.slice(start,end)+';return placementTiles')(
   {jsx:element,jsxs:element},'tile','tiles','badge',String);
 const row={key:'plan-a',label:'A',distance:10,minutes:20,stops:4};
 const routeOptions={legs:[row],replan:[{...row,minutes:12}]};
 const changes=[];
 const props={draft:{mode:'legs'},busy:false,routeOptions,setMode:m=>changes.push(m)};
 const draw=()=>render(props,en=>en).children[1].children;
 const [keep,replan]=draw();
 assert.equal(keep.children[2].component,'badge');
 assert.equal(keep['aria-checked'],true);
 assert.equal(replan['aria-checked'],false);
 const impact=tile=>tile.children[3].children[0].children[1].children[2];
 assert.equal(impact(keep),'20');
 assert.equal(impact(replan),'12');
 replan.onClick({type:'click'});
 assert.deepEqual(changes,['replan']);
 props.draft.mode='replan';
 props.busy=true;
 const [locked,selected]=draw();
 assert.equal(selected['aria-checked'],true);
 assert.equal(locked.children[2].component,'badge');
 locked.onClick({type:'click'});
 assert.deepEqual(changes,['replan']);
});
