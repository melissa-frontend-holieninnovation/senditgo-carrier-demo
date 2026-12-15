import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
let lang=process.argv[2], b=await chromium.launch({channel:'chrome'});
const base='https://melissa-frontend-holieninnovation.github.io/senditgo-carrier-demo/';
const lines=JSON.parse(readFileSync(new URL('./dispatch-script.json',import.meta.url)));
const ctx=await b.newContext({viewport:{width:1440,height:900},locale:'en-AU',timezoneId:'Australia/Sydney',reducedMotion:'reduce',colorScheme:'light'});
let p=await ctx.newPage(),meta={},ops=[];
p.setDefaultTimeout(14000);
p.on('request',r=>{if(!['GET','OPTIONS','HEAD'].includes(r.method())&&r.url().startsWith(base))ops.push(r.method())});
let button=k=>p.locator('[data-action="'+k+'"]');
const click=async (...ks)=>{for(let k of ks)await button(k).click()};
const open=async task=>{
  let r=await p.goto(base+(task==='roster'?'roster/?tour=roster-auto-assign&lang=':'tour/dispatch.html?task='+task+'&lang=')+lang,{waitUntil:'domcontentloaded'});
  assert.equal(r.status(),200);await p.evaluate(()=>document.fonts.ready);
};
try {
 const expected=await (await p.request.get(base+'tour/dispatch.js')).body();
 assert.equal(createHash('sha256').update(expected).digest('hex'), '19454326066ee15c2e0b1b92314d5f68dee0c4d398673d71ae352c8e577e4632');
 let coverage;
 for(const [task,rows] of Object.entries(lines)){
  await open(task==='batch'?'place':task);
  if(task==='batch')await click('choose','gap2');
  for(let i=0;i<rows.length;i++){
   const [key]=rows[i],id=task+'-'+i;
   let target=key?button(key):null;
   console.log(id,key);
   if(task==='roster'){
    const active=p.locator('[data-tour="roster-auto-assign"][lang="'+lang+'"][data-state="step"][data-step="'+(i+1)+'"]');
    await active.waitFor();
    target=!key?null:key==='next'?active.locator('[data-sgt="next"]'):p.getByTestId(key);
    if(i===1)coverage=await p.getByTestId('alloc-count').innerText();
    if(i===5)assert(await p.getByTestId('alloc-changes').locator('li').count()>0);
    if(i===8){assert.equal(coverage,await p.getByTestId('alloc-count').innerText());assert.equal(await p.getByTestId('alloc-foot').count(),0)}
   }else if(task==='recover'&&[4,7,9].includes(i)){
    await click('again',i===9?'unknown':'changed');
   }
   if(task==='batch'&&i===4)await button('review').waitFor();
   if(target){await target.waitFor();await target.scrollIntoViewIfNeeded();}
   await p.waitForTimeout(i===3&&task==='batch'?70:270);
   if(task!=='roster')assert.equal(await p.locator('html').getAttribute('lang'),lang);
   let rect=target?await target.boundingBox():null;
   if(rect)assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=1441&&rect.y+rect.height<=901);
   const state=await p.locator(task==='roster'?'.sgt-tip--main:visible':'main').innerText();
   if(task==='batch'&&i===3)assert(state.includes(lang==='en'?'Simulating':'模擬中'));
   if(task==='batch'&&i===9)assert.equal(await p.locator('.results .ok').count(),2);
   if(task==='transfer'&&i===7)assert(state.includes(lang==='en'?'No pickup receipt':'尚未收到取貨確認'));
   if(task==='recover'&&i===10)assert(state.includes(lang==='en'?'No retry needed':'不必重送'));
   meta[id]={rect,state};await p.screenshot({path:'film/'+id+'.png'});
   if(target)await target.click();
  }
 }
 assert.deepEqual(ops,[]);writeFileSync('film/states.json',JSON.stringify(meta));console.log('CAPTURE PASS',lang,Object.keys(meta).length);
} finally {await b.close()}
