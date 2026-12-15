import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../src/dispatch.js',import.meta.url),'utf8');
function example(task){
 const events=[],root={addEventListener(){},querySelector(){return {focus(){},getBoundingClientRect(){return {top:0,bottom:0}}}}};
 const ctx=vm.createContext({URL,URLSearchParams,document:{getElementById(){return root},documentElement:{},addEventListener(){}},location:new URL('https://example.org/?task='+task),history:{replaceState(){}},innerHeight:900,clearTimeout(){},setTimeout(fn){events.push(fn)}});
 vm.runInContext(code,ctx);
 return {read:()=>root.innerHTML,run(){events.reverse().forEach(f=>f());},do(...keys){for(const k of keys){assert(root.innerHTML.includes('data-action="'+k+'"'),k);vm.runInContext('handle('+JSON.stringify(k)+')',ctx);}return root.innerHTML;}};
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
 assert.match(ex.do('choose','gap1','stage','second','sima','simb','overlap'),/Neither draft changed/);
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
