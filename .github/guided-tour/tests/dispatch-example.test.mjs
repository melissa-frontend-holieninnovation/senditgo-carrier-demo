import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../src/dispatch.js',import.meta.url),'utf8');
function example(task, sessionStorage){
 const events=[],root={addEventListener(){},querySelector(){return {focus(){},getBoundingClientRect(){return {top:0,bottom:0}}}}};
 const ctx=vm.createContext({sessionStorage,URL,URLSearchParams,document:{getElementById(){return root},documentElement:{},addEventListener(){}},location:new URL('https://example.org/?task='+task),history:{replaceState(){}},innerHeight:900,clearTimeout(){},setTimeout(fn){events.push(fn)}});
 vm.runInContext(code,ctx);
 return {read:()=>root.innerHTML,oldest(){events.shift()();},next(){events.pop()();},run(){while(events.length)events.pop()();},do(...keys){for(const k of keys){assert(root.innerHTML.includes('data-action="'+k+'"'),k);vm.runInContext('handle('+JSON.stringify(k)+')',ctx);}return root.innerHTML;}};
}
test('All insertion positions preserve the choice when switching languages',()=>{
 for(let i=1;i<=3;i++)assert.match(example('place').do('choose','gap'+i,'lang','now'),new RegExp('已指派 · 第 '+(i+1)+' 站'));
});
test('Scanned shipment choice has no default and is not a receipt',()=>{
 const ex=example('transfer');assert.match(ex.do('pick','receive'),/Keep with Sophie/);
 assert.match(ex.do('handover','depot','back','keep','send'),/1 order · S0170025 stays with Sophie/);
 assert.match(ex.do('again','pick','receive','handover','depot','lang','send'),/尚未收到取貨確認/);
});
test('Independent previews, no duplicate, review with explicit selection',()=>{
 const ex=example('place');
 assert.match(ex.do('choose','gap1','stage','second','overlap'),/Neither draft changed/);
 assert.doesNotMatch(ex.read(),/data-action="review"/);
 assert.equal(ex.read().match(/Checking route…/g).length,2);
 ex.next();
 assert.match(ex.read(),/Sophie · 48214 · Checking route…/);
 assert.match(ex.read(),/Noah · 48400 · Ready to review/);
 assert.doesNotMatch(ex.read(),/data-action="review"/);
 ex.run();
 assert.doesNotMatch(ex.do('review','checka','checkb'),/data-action="commit"/);
 assert.match(ex.do('checka','commit'),/Not submitted · Preview kept/);
});
test('Known out of stock, stale address and unclear receipts require different actions',()=>{
 const ex=example('recover');
 assert.match(ex.do('stock','remain','final'),/order was not deleted/);
 assert.match(ex.do('again','changed','refresh','redo','final'),/Updated address/);
 assert.match(ex.do('again','changed','exclude','remain','final'),/Removed from this draft only/);
 assert.doesNotMatch(ex.do('again','unknown'),/data-action="final"/);
 assert.match(ex.do('status'),/No retry needed/);
});

test('Automatic checks cannot affect a new draft, and both can be assigned together',()=>{
 const ex=example('batch');
 ex.do('second','again','second');
 ex.oldest();ex.oldest();
 assert.doesNotMatch(ex.read(),/data-action="review"/);
 ex.run();
 assert.equal((ex.do('review','commit').match(/ · Confirmed/g)||[]).length,2);
 assert.doesNotMatch(code,/simulat|模擬|['"]sim['"]/i);
});
test('Changing the plan preserves protected stops, pickup, scan history and selection',()=>{
 for(const move of [true,false]){
  const ex=example('transfer');
  const original=ex.do('pick','receive',...(move?['handover','depot']:['keep']));
  assert.match(original,/Next stop · Protected.*Pickup · Oakfield Depot.*Parramatta.*Castle Hill.*Epping.*Eastwood/);
  assert.equal(original.match(/Recommendation:/g).length,1);
  const adjusted=ex.do('replan');
  assert.match(adjusted,/Next stop · Protected.*Pickup · Oakfield Depot.*Parramatta.*Eastwood.*Epping.*Castle Hill/);
  assert.equal(adjusted.match(/Recommendation:/g).length,1);
  assert.equal(ex.do('preserve'),original);
  assert.match(ex.do('replan','lang','lang','send'),/Parramatta.*Eastwood.*Epping.*Castle Hill/);
  assert.match(ex.read(),move?/Original scan kept/:/S0170025 stays with Sophie/);
  assert.match(ex.read(),/No pickup receipt yet/);
  assert.doesNotMatch(ex.read(),/Recommendation:/);
 }
});
test('Confirmed order leaves the queue, preserving the other order and language on exit',()=>{
 const ex=example('place');
 assert.match(ex.do('choose','gap2'),/33 Saltbush Rise Lane.*Proposed stop.*12 Gumflower Lane/);
 const done=ex.do('now','lang');
 const left=done.split('</section>')[0];
 assert.doesNotMatch(left,/S0170061/);
 assert.match(left,/S0170062/);
 assert.match(done,/order-management\/\?lang=zh-TW/);
 assert.match(ex.do('lang'),/order-management\/\?lang=en/);
});
test('Protected third stop and earlier damaged delivery match Liam’s actual run, with no premature pickup',()=>{
 const ex=example('transfer');
 const choice=ex.do('pick','receive');
 assert.match(choice,/NSW AM1.*Prospect.*Seven Hills.*S0170044.*Baulkham Hills.*Next stop · Protected.*Castle Hill.*Epping.*Eastwood/);
 assert.doesNotMatch(choice,/Pickup · Oakfield Depot/);
 assert.match(ex.do('handover'),/Plan depot pickup/);
 assert.match(ex.do('depot','replan','lang'),/Baulkham Hills.*取貨 · Oakfield 倉庫.*Parramatta.*Rydalmere/);
 assert.match(ex.do('send'),/尚未收到取貨確認/);
});
test('Select neither, either or both; never assign a saved run a second time',()=>{
 for (const selected of ['a','b']){
  const other=selected==='a'?'b':'a';
  const ex=example('batch');
  ex.do('second','overlap'); ex.run();
  const both=ex.do('review');
  assert.doesNotMatch(both,/Neither draft changed/);
  assert.match(both,/Both runs are already selected/);
  assert.equal((both.match(/data-action="check[ab]" aria-pressed="true"/g)||[]).length,2);
  const none=ex.do('checka','checkb');
  assert.match(none,/Select at least one run/);
  assert.doesNotMatch(none,/data-action="commit"/);
  const partial=ex.do('check'+selected,'commit');
  assert.match(partial,/Review remaining draft/);
  assert.equal((partial.match(/ · Confirmed/g)||[]).length,1);
  const resume=ex.do('lang','resume');
  assert(!resume.includes('data-action="check'+selected+'"'));
  assert(resume.includes('data-action="check'+other+'"'));
  assert.match(resume,/指派已選項目（1）/);
  assert.doesNotMatch(resume,/尚未指派。/);
  assert.match(ex.do('back'),/核對剩下的草稿/);
  const done=ex.do('resume','commit','lang');
  assert.equal((done.match(/ · Confirmed/g)||[]).length,2);
  assert.doesNotMatch(done,/data-action="(commit|resume|checka|checkb)"/);
 }
});

function store(){
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
for (const saved of ['a','b']) test('Retain receipt '+saved+' across exercise changes, language switch, reload and restaging',()=>{
 const tab=store(), other=saved==='a'?'b':'a';
 let ex=example('batch',tab);
 ex.do('second');ex.run();
 ex.do('review','check'+other,'commit');
 assert.match(ex.do('transfer','batch'),/Review remaining draft/);
 ex=example('batch',tab);
 assert.match(ex.read(),/Review remaining draft/);
 const pending=ex.do('lang','resume','lang');
 assert(!pending.includes('data-action="check'+saved+'"'));
 assert(pending.includes('data-action="check'+other+'"'));
 ex.do('place','choose','gap3','stage');
 assert.match(ex.read(),/Only the remaining draft/);
 assert.equal((ex.do('commit').match(/ · Confirmed/g)||[]).length,2);
 const done=example('batch',tab);
 assert.doesNotMatch(done.read(),/data-action="(commit|resume|second)"/);
 done.do('again');
 assert.match(example('batch',tab).read(),/Add to Noah/);
});
test('Resume unfinished route checks and keep position, even if tab storage is unavailable',()=>{
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 const ex=example('place',blocked);
 ex.do('choose','gap3','stage','second','transfer','batch');ex.run();
 assert.match(ex.do('review'),/After stop 3/);
 const tab=store(), draft=example('batch',tab);
 draft.do('second');draft.next();
 const resumed=example('batch',tab);
 assert.doesNotMatch(resumed.read(),/data-action="review"/);
 resumed.run(); assert.match(resumed.read(),/data-action="review"/);
});
test('Ignore invalid saved exercise values and keep fresh tabs isolated',()=>{
 const ex=example('batch',{getItem:()=>JSON.stringify({step:3,a:'saved',b:'ready',gap:'invalid'})});
 assert.match(ex.read(),/Add to Noah/);
 assert.match(example('batch',store()).read(),/Add to Noah/);
});
