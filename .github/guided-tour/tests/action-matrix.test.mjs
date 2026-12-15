import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchOM} from '../tools/lib/om-au.mjs';

// Read the same permission table, order menus and editor predicates that ship.
// Only the clock-based protected stop and the current account are fixture inputs.
const file=process.env.CARRIER_BUNDLE;
function matrix(){
 const bundle=readFileSync(file,'utf8');
 assert.equal(createHash('sha256').update(bundle).digest('hex'),'df1dbc5241f244d2eec06f1ee09e23770789eef3305fc734f58079110eceacef');
 const src=patchOM(bundle);
 assert(src.includes('done:(r,o)=>orderNotice(n,location.pathname,kt.getState().storageWarning,r,o)'));
 assert(src.includes('fn=dt=>{kt.setState({selectedKey:mi(dt)}),t(a("/run-management/order-management"))}'));
 function slice(a,b){
  const start=src.indexOf(a),end=src.indexOf(b,start+a.length);
  assert(start>=0&&end>start,a);
  return src.slice(start,end);
 }
 const title=slice('"data-testid":"os-open-om",children:', '})]}),').split('children:')[1];
 const body=["const De=order;",
   slice('function RT(e){return!0}function b$e',',_$e=')+';',
   'const '+slice('GCe=[9,10,11,12,13,14,15]',',G8=')+';',
   slice('function Sl(e){return e.isDeleted','const Wd='),
   'const '+slice('rX=e=>[1,2,3].includes(e.statusId)','function WIe('),
   slice('function Zg(e,t){','const Uq='),
   slice('function BS(e,t){','function '),
   slice('function Rq(e){','function '),
   slice('function tY(e,t){','function rY(e,t)'),
   slice('function Kje(e){','function Xje('),
   'const _=g=>w$e(role,g),y=1,s={can:_,role,world:v,fleetId:y},kt=fn=>fn(s);kt.getState=()=>s;',
   'const ss=()=>locked?{stopId:"stop"}:null,location={search:"?lang="+o},L0="delay",a1="date",Bh="return",ad=()=>"",Ft=false;',
   'const '+slice('J_=e=>{const{world:t,can:n}=kt.getState()',';function e8e')+';',
   'const '+slice('Fe=dt=>{const bn=dt.runSheetId?',',Nt=')+';',
   'const '+slice('hn=dt=>_("drv_sched_exc_rpt")',',et=dt=>')+';',
   'const edit=Kje(order),actions=[...Wn(order),...Jn(order,true)];',
   'if(o==="zh-TW"&&actions.some(a=>!/[一-鿿]/.test(a.label)))throw Error("Untranslated Order Status action");',
   'return actions.map(a=>a.key).concat(Object.keys(edit).filter(k=>edit[k].shown&&!edit[k].reason),Fe(order)&&!blocksDispatch(v,order,ss)&&/Change Driver|改派司機/.test('+title+') ? ["change"]:[]).sort()'
 ].join('\n');
 return Function('role','v','order','locked','o',body);
}
test('Carrier role matrix against the original delivery editor, item editor and order actions',{skip:!file},()=>{
 const read=matrix();
 for(const role of ['admin','dispatcher','planner','viewer']){
  const full=['dispatcher','admin'].includes(role),plan=role!=='viewer';
  for(const [id,status,assigned,started,locked,pod,actions,planning] of [
    ['unallocated',2,false,false,false,false,'delivery items setDate cancel finish','setDate'],
    ['awaiting',3,true,false,false,false,'delivery items delay change cancel finish report','delay change'],
    ['active',8,true,true,false,false,'delivery change cancel finish report','change'],
    ['S0170029',8,true,true,false,false,'',''],
    ['protected',8,true,true,true,false,'report',''],
    ['delivered',11,true,true,false,true,'pod report','pod'],
    ['cancelled',9,true,true,false,false,'',''],
    ['closed',15,true,true,false,false,'report','']
  ]){
   const order={id,statusId:status,fleetId:1,runSheetId:assigned?48213:null,items:[{quantity:1}],coordinate:[1,2],pod:pod?{}:null};
   const run={id:48213,fleetId:1,planStartTime:started?'07:00':null,stops:[{kind:'delivery',id:'stop',orderIds:[id],actualArrival:pod?'09:00':null}]};
   const w={orders:{[id]:order},runSheets:{48213:run},groups:[]};
   const expected=full?actions:plan?planning:pod?'pod':'';
   for(const lang of ["en","zh-TW"])assert.deepEqual(read(role,w,order,locked,lang),expected.split(' ').filter(Boolean).sort(),role+' '+id);
  }
 }
});
