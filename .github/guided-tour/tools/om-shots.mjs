import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try {
for(const lang of ['en','zh-TW']){
 const p=await b.newPage({viewport:{width:1360,height:820}, reducedMotion:'reduce',deviceScaleFactor:1.3})
 p.setDefaultTimeout(9000);
 const go=async(...keys)=>{for (const k of keys) await p.locator('[data-action="'+k+'"]').click()}
 const shot=async(name)=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'images/'+lang+'-'+name+'.png',fullPage:true})}
 await p.goto('http://127.0.0.1:4173/tour/dispatch.html?task=place&lang='+lang)
 await go('choose','gap2')
 await shot('place')
 await go('stage','second','sima','simb','review')
 await shot('batch')
 await go('transfer','pick','receive')
 await shot('scan')
 await go('handover','depot')
 await shot('transfer')
 await go('recover','stock')
 await shot('recover')
 await go('again','unknown')
 await shot('unknown')
 await p.close()
}
}finally{await b.close()}
