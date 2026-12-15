import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const code=readFileSync(new URL('./fixtures/dispatch.js',import.meta.url),'utf8');
function practice(task='recover',tab=new Map()){
 const timers=[];
 const root={addEventListener(){},querySelector(){return {focus(){},getBoundingClientRect(){return {top:0,bottom:1}}}}};
 const context=vm.createContext({
  URL,URLSearchParams,document:{getElementById:()=>root,documentElement:{},addEventListener(){}},
  location:new URL('https://example.org/?task='+task),history:{replaceState(){}},innerHeight:900,
  sessionStorage:{getItem:k=>tab.get(k),setItem:(k,v)=>tab.set(k,v)},setTimeout:fn=>timers.push(fn)
 });
 vm.runInContext(code,context);
 const run=(...actions)=>{
  for(const key of actions){
   assert(root.innerHTML.includes('data-action="'+key+'"'),'expected action '+key);
   vm.runInContext('handle('+JSON.stringify(key)+')',context);
   while(timers.length)timers.shift()();
  }
  return root.innerHTML;
 };
 return run;
}
const results=html=>html.split('<section class="results">')[1].split('</section>')[0];

test('A competing assignment refreshes the affected order and never offers it again',()=>{
 const run=practice();
 const stale=run('conflict');
 assert.match(stale,/Another dispatcher assigned S0170061/);
 assert.doesNotMatch(stale,/data-action="final"/);
 assert.match(run('syncOrder','lang'),/已由其他調度人員指派/);
 assert.match(run('lang','remain'),/Assign 1 order/);
 const receipt=results(run('final'));
 assert.match(receipt,/S0170062 → Noah/);
 assert.doesNotMatch(receipt,/S0170061|data-action="final"/);
});
test('An unavailable driver requires a new eligible run or exclusion, keeping the other order',()=>{
 const run=practice();
 assert.match(run('unavailable'),/Sophie is unavailable/);
 assert.match(run('replace','lang'),/Noah.*48400/);
 assert.match(run('lang','redo'),/S0170062.*S0170061/);
 const done=results(run('final'));
 assert.match(done,/Noah · 48400/);
 assert.doesNotMatch(done,/Sophie/);
 assert.match(results(run('again','unavailable','exclude','remain','final')),/S0170062 → Noah/);
});
test('A revised route invalidates only the affected stop and requires another review',()=>{
 const run=practice();
 const stale=run('route');
 assert.match(stale,/Route changed.*S0170062.*Preview kept/);
 assert.doesNotMatch(stale,/data-action="(redo|final)"/);
 assert.match(run('recalculate','lang'),/第 3 站後/);
 assert.match(results(run('lang','redo')),/After stop 3/);
 assert.match(results(run('final')),/After stop 3.*Confirmed/);
});
test('Reconnect checks both results and resumes only the unsent order',()=>{
 const run=practice();
 assert.doesNotMatch(run('offline'),/data-action="(final|remain)"/);
 assert.match(run('reconnect','lang'),/查詢指派結果/);
 assert.doesNotMatch(run('lang'),/data-action="final"/);
 const partial=run('readback');
 assert.match(partial,/S0170061.*Confirmed.*S0170062.*Draft restored/);
 assert.match(results(run('remain')),/Assign 1 order/);
 const receipt=results(run('final'));
 assert.match(receipt,/S0170062 → Noah/);
 assert.doesNotMatch(receipt,/S0170061|data-action="final"/);
});
for(const key of ['a','b'])test('Discard only draft '+key+' with confirmation, retaining the other across reload',()=>{
 const tab=new Map(), run=practice('batch',tab);
 const other=key==='a'?'b':'a';
 run('second','review','drop'+key);
 assert.match(run('lang'),/捨棄/);
 assert.match(run('lang','cancelDrop'),/Assign selected \(2\)/);
 const view=run('drop'+key,'confirmDrop');
 assert.match(view,/Draft discarded/);
 assert.doesNotMatch(view,new RegExp('data-action="check'+key+'"'));
 const resumed=practice('batch',tab);
 assert.match(resumed(),new RegExp('data-action="check'+other+'"'));
 assert.match(resumed(),/Assign selected \(1\)/);
 const done=results(resumed('commit'));
 assert.equal((done.match(/ · Confirmed/g)||[]).length,1);
 assert.match(done,/Draft discarded/);
 assert.doesNotMatch(done,/data-action="resume"/);
 assert.match(results(practice('batch',tab)()),/Draft discarded/);
});
test('Discarding the remaining draft preserves the first confirmation without a second send',()=>{
 const tab=new Map(),run=practice('batch',tab);
 run('second','review','checkb','commit','resume');
 assert.doesNotMatch(run(),/data-action="dropa"/);
 run('dropb','confirmDrop');
 const done=practice('batch',tab)();
 assert.match(done,/Confirmed.*Draft discarded/);
 assert.doesNotMatch(done,/data-action="(commit|resume|checka|checkb)"/);
});
test('Discarding both drafts does not invent a confirmation or submit either order',()=>{
 const tab=new Map(),run=practice('batch',tab);
 run('second','review','dropb','confirmDrop','dropa','confirmDrop');
 const done=results(practice('batch',tab)());
 assert.equal((done.match(/Draft discarded/g)||[]).length,2);
 assert.doesNotMatch(done,/Confirmed|data-action="(commit|resume)"/);
});
