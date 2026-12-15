// A self-contained earlier snapshot. This never reads or writes the live demo world.
const ids=['S0170061','S0170062'];
const run=['prospect','seven','baulkham','S0170022','epping','eastwood'];
const original='Tyler Reed', corrected='Taylor Reed';
export function start(){
  return {step:0,recipient:original,correct:false,selected:[],gap:0,ack:false,collected:false};
}
export function restore(raw){
  try {
    const s=JSON.parse(raw);
    if(!s || !Number.isInteger(s.step) || s.step<0 || s.step>5 ||
      s.ack!==false || s.collected!==false || typeof s.correct!=='boolean' ||
      s.recipient!==(s.step>=2?corrected:original) || (s.step!==1 && s.correct) ||
      !Array.isArray(s.selected) || s.selected.length!==new Set(s.selected).size ||
      s.selected.some(id=>!ids.includes(id)) || (s.step<2 && s.selected.length) ||
      (s.step>=3 && !s.selected.length) || ![0,2,3,4].includes(s.gap) ||
      (s.step<3 && s.gap) || (s.step>=4 && !s.gap)) return start();
    return s;
  } catch { return start(); }
}
export function apply(s,k){
  const n=s.step;
  if(k==='reset')return start();
  if(n===0 && k==='edit')return {...s,step:1};
  if(n===1){
    if(k==='correct')return {...s,correct:true};
    if(k==='cancel'||k==='back')return start();
    if(k==='save' && s.correct)return {...s,recipient:corrected,step:2,correct:false};
  }
  if(n===2){
    if(ids.includes(k))return {...s,selected:ids.filter(id=>id===k?!s.selected.includes(id):s.selected.includes(id))};
    if(k==='place' && s.selected.length)return {...s,step:3};
  }
  if(n===3){
    if(k==='back')return {...s,step:2,gap:0};
    if(['after2','after3','after4'].includes(k))return {...s,gap:Number(k.slice(-1))};
    if(k==='review' && s.gap)return {...s,step:4};
  }
  if(n===4){
    if(k==='back')return {...s,step:3};
    if(k==='assign' && s.selected.length && [2,3,4].includes(s.gap))
      return {...s,step:5};
  }
  return s;
}
export function route(s){
  const result=run.slice();
  if(s.step>=4)result.splice(s.gap,0,'pickup',...s.selected);
  return result;
}
export function available(s){
  return ids.filter(id=>s.step!==5 || !s.selected.includes(id));
}

export function render(s,zh=false,view='list'){
  const t=(a,b)=>zh?b:a;
  const n=s.step, done=n===5, map=view==='map';
  const btn=(k,name,primary=false,disabled=false,pressed=null)=>
    '<button type="button" data-action="'+k+'"'+(primary?' class="primary"':'')+
    (disabled?' disabled':'')+(pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+name+'</button>';
  const back=btn('back',t('Back','上一步'));
  const places={
    prospect:['Prospect',t('Delivered','已送達')],
    seven:['Seven Hills',t('Approaching · Protected','即將抵達 · 不可變更')],
    baulkham:['Baulkham Hills','21 Redgum Reach Lane'],
    S0170022:['Castle Hill','S0170022 · '+s.recipient],
    epping:['Epping','16 Paperbark Gate Lane'],
    eastwood:['Eastwood','90 Ironbark Glen Lane'],
    pickup:['Oakfield Depot',t('Planned pickup','預定取貨')],
    S0170061:['North Ryde','S0170061'],
    S0170062:['100 Bluewattle Crescent','S0170062']
  };
  const coach=[
    [t('Correct an upcoming delivery','更正後續站點的配送資料'),t('Liam is approaching stop 2. Open Edit Order for S0170022 at Castle Hill.','Liam 即將抵達第 2 站。開啟 Castle Hill 訂單 S0170022 的「編輯訂單」。')],
    s.correct?[t('Save the correction','儲存更正內容'),t('Save Taylor Reed as the recipient. Cancel keeps Tyler Reed.','儲存收件人 Taylor Reed。取消會保留原本的 Tyler Reed。')]:
      [t('Check the recipient','核對收件人'),t('The customer confirmed Taylor Reed. Select the corrected name.','客戶已確認收件人為 Taylor Reed。請選擇正確的姓名。')],
    [t('Add orders to Liam’s existing run','將訂單加入 Liam 目前的運送計劃'),t('Select S0170061 and S0170062. You can also practise with one order.','勾選 S0170061 與 S0170062，也可以只選一筆練習。')],
    [t('Plan collection before delivery','先安排取貨，再配送'),t('Choose where Liam will visit Oakfield Depot. The new deliveries follow pickup.','選擇 Liam 前往 Oakfield 倉庫取貨的時機。新增的配送站點會排在取貨之後。')],
    [t('Review the proposed stops','核對預計調整的站點'),t('Check the pickup and delivery numbers. Assign when the sequence is right.','核對取貨和配送的站次。確認順序正確後再按「指派」。')],
    [t('Compare the assigned stops','比對已指派的站點'),map?t('Match each numbered marker to the List. Check the receipt for outstanding actions.','比對地圖標記與清單站次，並查看指派結果中尚待確認的事項。'):t('Open Map and compare the same stop numbers. Reload to check that your changes were saved.','開啟「地圖」比對站次。重新整理頁面，即可確認變更是否已儲存。')]
  ][n];
  const heading=t('Run in progress','配送中的運送計劃');
  const active=s.selected.join(' · ');
  const excluded=available(s).join(' · ')||t('None','無');
  let action='';
  if(n<2)action='<h2>'+t('Order Status','訂單狀態')+'</h2><h3>S0170022 · Castle Hill</h3><p>'+t('Recipient','收件人')+' · '+s.recipient+'</p>'+
    (n===0?btn('edit',t('Edit Order','編輯訂單'),true):
      '<p>'+t('Confirmed correction','已確認的更正資料')+'</p>'+btn('correct',(s.correct?'✓ ':'')+corrected,!s.correct,false,s.correct)+
      '<div class="buttons">'+btn('cancel',t('Cancel','取消'))+btn('save',t('Save','儲存'),s.correct,!s.correct)+'</div>')+
    '<div class="note">'+t('Only this recipient changes. Completed deliveries, collected items and the next stop stay protected.','本次只更正收件人。已完成的配送、已取貨品項及即將抵達的站點均維持不變。')+'</div>';
  if(n===2)action='<h2>'+t('Unallocated Orders','未分配訂單')+'</h2><p>'+t('Awaiting pickup at Oakfield Depot','待至 Oakfield 倉庫取貨')+'</p>'+
    ids.map(id=>btn(id,(s.selected.includes(id)?'✓ ':'')+id+' · '+places[id][0],false,false,s.selected.includes(id))).join('')+
    btn('place',t('Plan pickup','安排取貨')+' ('+s.selected.length+')',s.selected.length>0,!s.selected.length);
  if(n===3)action='<h2>'+t('Pickup · Oakfield Depot','取貨 · Oakfield 倉庫')+'</h2><p>'+active+'</p>'+
    [1,2,3,4].map(i=>btn('after'+i,(s.gap===i?'✓ ':'')+t('After stop '+i,'第 '+i+' 站之後')+' · '+places[run[i-1]][0]+(i===1?t(' · Protected approach',' · 下一站不可變更'):''),false,i===1,s.gap===i)).join('')+
    '<div class="buttons">'+back+btn('review',t('Review','檢視變更'),!!s.gap,!s.gap)+'</div>';
  if(n>=4)action='<h2>'+ (done?t('Assignment confirmed','已確認指派'):t('Draft · Review changes','草稿 · 檢視變更'))+'</h2>'+
    '<p><strong>Liam Wilson · 48213</strong></p><p>'+active+'</p>'+
    '<div class="note">'+t('Pickup at stop '+(s.gap+1)+'. Existing stops keep their order.','第 '+(s.gap+1)+' 站取貨。原有站點的先後順序不變。')+'</div>'+
    (done?'<p class="warning">'+t('Driver acknowledgement pending','司機尚未確認收到更新')+'<br>'+t('Collection unconfirmed','尚未確認取貨')+'</p><p>'+t('Still unallocated','仍未分配')+' · '+excluded+'</p>':
      '<p>'+t('Assign updates this practice run only. Pickup still needs confirmation.','指派只會更新本次練習的路線，仍須另行確認取貨。')+'</p><div class="buttons">'+back+btn('assign',t('Assign','指派'),true)+'</div>');
  const stops=route(s);
  // Numbered route diagram, deliberately independent of any geographic basemap.
  const coords={prospect:[29,104],seven:[63,57],baulkham:[118,37],S0170022:[179,29],epping:[226,61],eastwood:[277,44],pickup:[102,110],S0170061:[169,98],S0170062:[231,129]};
  const points=stops.map(id=>coords[id].join(',')).join(' ');
  const schematic='<svg viewBox="0 0 308 160" aria-hidden="true"><polyline fill="none" stroke="#003df2" stroke-width="3" points="'+points+'"/>'+
    stops.map((id,i)=>'<g transform="translate('+coords[id].join(' ')+')"><circle r="13" fill="'+(run.includes(id)?'#166471':'#003df2')+'"/><text text-anchor="middle" fill="white" y="5">'+(i+1)+'</text></g>').join('')+'</svg>';
  const rows=stops.map((id,i)=>'<li data-stop="'+id+'" class="'+(run.includes(id)?'':'inserted')+'"><b>'+(i+1)+'</b><span>'+places[id][0]+'</span><small>'+places[id][1]+'</small></li>').join('');
  return '<header><img src="../brand/logo.svg" alt="SenditGo"><span>'+t('Earlier snapshot · Practice only','較早的配送情境 · 僅供練習')+'</span>'+
    btn('lang',zh?'English':'繁體中文')+'<a href="../run-management/order-management/?lang='+(zh?'zh-TW':'en')+'">'+t('Leave','離開練習')+'</a></header>'+
    '<div class="wrap"><div class="title"><h1>'+heading+'</h1>'+btn('reset',t('Restart exercise','重新練習'))+'</div>'+
    '<div class="coach" tabindex="-1"><strong>'+(n+1)+' / 6 · '+coach[0]+'</strong><p>'+coach[1]+'</p></div>'+
    '<div class="layout"><section class="actions">'+action+
    (n>=2?'<p class="saved">✓ S0170022 · '+s.recipient+' · '+t('Saved','已儲存')+'</p>':'')+'</section>'+
    '<section><div class="title"><h2>Liam Wilson · 48213</h2><nav aria-label="'+t('Route view','路線檢視')+'">'+
    btn('list',t('List','清單'),false,false,!map)+btn('map',t('Map','地圖'),false,false,map)+'</nav></div>'+
    '<p>'+t('NSW AM1 · On the road','NSW AM1 · 配送中')+' · '+(n===4?t('Preview','預覽'):t('Current route','目前路線'))+'</p>'+
    (map?schematic+'<small>'+t('Schematic map · Numbers follow the stop list','路線示意圖 · 編號與站點清單一致')+'</small>':'')+
    '<ol>'+rows+'</ol></section></div><footer>'+t('Sample data for this tab only. No driver will be contacted.','僅使用本分頁的範例資料，不會通知司機。')+'</footer></div>';
}
if(typeof document!=='undefined'){
  const root=document.getElementById('road-practice');
  const key='senditgo.practice.on-road.v1';
  const url=new URL(location.href);
  let zh=url.searchParams.get('lang')==='zh-TW',view='list',state=start(),persist=true;
  try{state=restore(sessionStorage.getItem(key));}catch{persist=false}
  function draw(focus){
    document.documentElement.lang=zh?'zh-TW':'en';
    document.title=zh?'SenditGo · 配送中調整練習':'SenditGo · On-road practice';
    root.innerHTML=render(state,zh,view);
    if(!persist)root.querySelector('footer').textContent=zh?'瀏覽器無法儲存練習進度。重新整理後將從頭開始。':'Storage unavailable. Reloading restarts this exercise.';
    if(focus)(root.querySelector('[data-action="'+focus+'"]')||root.querySelector('.coach')).focus();
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||button.disabled)return;
    const k=button.dataset.action;
    if(k==='lang'){
      zh=!zh;
      url.searchParams.set('lang',zh?'zh-TW':'en');
      history.replaceState(null,'',url);
    }else if(k==='list'||k==='map')view=k;
    else{
      state=apply(state,k);
      if(k==='reset'||k==='assign')view='list';
      try{sessionStorage.setItem(key,JSON.stringify(state))}catch{persist=false}
    }
    draw(k==='reset'||k==='correct'?'coach':k);
  });
  draw();
}
