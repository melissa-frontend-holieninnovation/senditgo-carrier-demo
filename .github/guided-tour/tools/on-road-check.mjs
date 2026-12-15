import assert from 'node:assert/strict';

// The isolated early snapshot has different protected stops from the later
// native fixture in active-check.mjs. Never seed either from the other.
export async function checkOnRoad(browser,base,options){
  for(const lang of ['en','zh-TW']){
    const zh=lang==='zh-TW';
    const ctx=await browser.newContext(options);
    try{
      const page=await ctx.newPage(), errors=[],requests=[];
      page.setDefaultTimeout(10000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>{
        if(['fetch','xhr','websocket'].includes(request.resourceType())||request.method()!=='GET')
          requests.push(request.url());
      });
      const res=await page.goto(new URL('tour/on-road-practice.html?lang='+lang,base).href,{waitUntil:'domcontentloaded'});
      assert.equal(res?.status(),200);
      const button=key=>page.locator('button[data-action="'+key+'"]');
      const screen=()=>page.locator('.actions').innerText();
      const sequence=()=>page.locator('li[data-stop]').evaluateAll(rows=>rows.map(row=>row.dataset.stop));
      const go=async(...keys)=>{
        for(const key of keys){
          const control=button(key);
          await control.waitFor({state:'visible'});
          assert(await control.isEnabled(),lang+' '+key);
          if(zh)await control.press('Enter');
          else await control.click();
        }
      };
      const initial=['prospect','seven','baulkham','S0170022','epping','eastwood'];
      const expected=['prospect','seven','pickup','S0170061','S0170062','baulkham','S0170022','epping','eastwood'];
      await button('edit').waitFor({state:'visible'});
      assert.deepEqual(await sequence(),initial);
      assert.match(await page.locator('[data-stop="seven"]').innerText(),zh?/即將抵達/:/Approaching/);
      await go('edit');
      assert(await button('save').isDisabled());
      await go('correct','cancel');
      assert.match(await screen(),/Tyler Reed/);
      await go('edit','correct','save');
      assert(await button('place').isDisabled());
      await go('S0170061','S0170062','place');
      assert(await button('after1').isDisabled());
      assert(await button('review').isDisabled());
      await go('after3','review','back','after2','review');
      assert.deepEqual(await sequence(),expected);
      assert.match(await screen(),zh?/草稿/:/Draft/);
      await go('lang','lang');
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.deepEqual(await sequence(),expected);
      await go('assign');
      const receipt=await screen();
      assert.match(receipt,zh?/已確認指派/:/Assignment confirmed/);
      assert.match(receipt,zh?/司機尚未確認收到更新/:/Driver acknowledgement pending/);
      assert.match(receipt,zh?/尚未確認取貨/:/Collection unconfirmed/);
      assert.match(receipt,zh?/仍未分配 · 無/:/Still unallocated · None/);
      assert.match(receipt,/Liam Wilson · 48213/);
      assert.match(receipt,/S0170061 · S0170062/);
      assert.match(receipt,/S0170022 · Taylor Reed/);
      assert.equal(await button('assign').count(),0);
      assert.deepEqual(await sequence(),expected);
      await page.reload({waitUntil:'domcontentloaded'});
      assert.equal(await screen(),receipt);
      await go('map');
      assert.deepEqual(await sequence(),expected);
      assert.deepEqual(await page.locator('svg g text').allTextContents(),expected.map((_,i)=>String(i+1)));
      await go('list');
      assert.deepEqual(await sequence(),expected);
      assert.equal(await page.locator('svg').count(),0);
      await go('reset');
      assert.deepEqual(await sequence(),initial);
      assert.match(await screen(),/Tyler Reed/);
      assert.deepEqual(errors,[]);
      assert.deepEqual(requests,[]);
      assert.equal(await page.evaluate(()=>localStorage.length),0);
      console.log('On-road exercise PASS',lang,'cancel, edit, collection, exact insertion, acknowledgement, List/Map, reload and reset');
    }finally{await ctx.close()}
  }
}
