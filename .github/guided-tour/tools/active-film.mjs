import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
let lang=process.argv[2], b=await chromium.launch({channel:'chrome'});
const base='https://melissa-frontend-holieninnovation.github.io/senditgo-carrier-demo/';
const lines=JSON.parse(readFileSync(new URL('./active-script.json',import.meta.url)));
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
const id=k=>p.getByTestId(k);
const step=async n=>{const d=p.locator('[data-tour="on-road"][data-step="'+n+'"][data-state="step"]');await d.locator('.sgt-tip--main:visible').waitFor();return d};
const shot=async (group,i,target,box)=>{
 let key=group+'-'+i;
 if(target)await target.waitFor({state:'visible'});
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(610);
 const state=await box.innerText();
 assert(state.length>3);const rect=target?await target.boundingBox():null;
 if(rect)assert(rect.y>=0&&rect.y+rect.height<=901,key+' target outside viewport');
 meta[key]={state,rect};
 await p.screenshot({path:'film/'+key+'.png',animations:'disabled'});
 console.log('Captured',key,lang);
};
try {
 let source;
 for(let attempt=0;attempt<20;attempt++){
   source=await p.request.get(base+'tour/tours/on-road.js?rev=b4026092acdbb52dd1747df145c6da1c4a9566f2');
   if(source.ok())break;
   await p.waitForTimeout(12000);
 }
 assert.equal(createHash('sha256').update(await source.body()).digest('hex'),'2d0d2697c976f28a493a341115dbb5422c3f6838b71222c60bc7904b082d4f66');
 await p.goto(base+'run-management/order-status/S0170022/?tour=on-road&lang='+lang,{waitUntil:'domcontentloaded'});
 for(let i=0;i<6;i++){
   const d=await step(i+1),key=lines.active[i][0],el=key==='next'?d.locator('[data-sgt="next"]'):id(key);
   await shot('active',i,el,d.locator('.sgt-tip--main'));
   if(i<5)await p.keyboard.press('Enter');
 }
 for(const n of ['S0170061','S0170062']){
   const label=id('pending-check-'+n);
   await label.click();assert(await label.getByRole('checkbox').isChecked());
 }
 await shot('active',6,id('om-bar-assign'),p.locator('body'));
 await id('om-bar-assign').click();
 const dock=id('om-placement-bar'),run=id('om-receiving-run');
 await shot('active',7,run,dock);
 const option=run.locator('option').filter({hasText:/48213/});
 await run.selectOption({value:await option.getAttribute('value')});
 const picker=id('om-position-by-address');
 await picker.waitFor();
 const key=await picker.locator('option:not([disabled])').evaluateAll(opts=>opts.find(o=>JSON.parse(o.value)[0]==='48213-s3')?.value);
 assert(key);await picker.selectOption({value:key});
 await id('om-route-recommendation').waitFor();
 await shot('active',8,picker,dock);
 const cancel=dock.getByRole('button',{name:/^(Cancel|取消)$/i});
 await shot('active',9,cancel,dock);await cancel.click();await dock.waitFor({state:'hidden'});
 const d6=await step(6),next=d6.locator('[data-sgt="next"]');
 await shot('active',10,next,d6.locator('.sgt-tip--main'));await next.click();
 const d7=await step(7),link=d7.locator('a[href*="task=transfer"]');
 await shot('active',11,link,d7.locator('.sgt-tip--main'));
 await p.goto(new URL(await link.getAttribute('href'),p.url()).href,{waitUntil:'domcontentloaded'});
 for(const [i,[key]] of lines.transfer.entries()){
  const el=key==='end'?null:button(key);
  if(el)await el.scrollIntoViewIfNeeded();
  await shot('transfer',i,el,p.locator('main'));
  if(el)await el.click();
 }
 assert(meta['transfer-6'].state.includes(lang==='en'?'No pickup receipt':'尚未收到取貨確認'));
 assert.deepEqual(ops,[]);console.log('Verified recording',lang);
} finally {writeFileSync('film/states.json',JSON.stringify(meta));await b.close()}
