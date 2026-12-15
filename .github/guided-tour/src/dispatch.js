// Interactive design exercise, separate from the demo store and all network clients.
// All events are examples. Receipt checks and stop positions use sample data.
const root=document.getElementById('app');
const params=new URLSearchParams(location.search);
const modes=['place','transfer','batch','recover'];
let zh=params.get('lang')==='zh-TW';
let task=modes.includes(params.get('task'))?params.get('task'):'place';
let s={};
const t=(en,tw)=>zh?tw:en;
const names=()=>[t('Add a stop','插入站點'),t('Change driver','更換司機'),t('Assign together','一起指派'),t('Order changed','訂單異動')];
const ch=(k,label,primary=false)=>'<button type="button" data-action="'+k+'" class="'+(primary?'primary focus':'')+'">'+label+'</button>';
const actions=(...buttons)=>'<div class="buttons">'+buttons.join('')+'</div>';
const panel=(title,desc,content,cls='')=>'<section class="'+cls+'"><h2>'+title+'</h2><p>'+desc+'</p><div class="list">'+content+'</div></section>';
const item=(title,body='',cls='item')=>'<div class="'+cls+'"><strong>'+title+'</strong>'+(body?'<p>'+body+'</p>':'')+'</div>';
const stop=(num,place,note='')=>'<div class="item row"><b class="pin">'+num+'</b><span>'+place+(note?'<br><small>'+note+'</small>':'')+'</span></div>';
const back=()=>ch('back',t('Back','上一步'));
const reset=()=>{s={step:0,gap:0,scanned:null,replan:false,a:'draft',b:'draft',checkedA:true,checkedB:true};};
const go=(n)=>{s.step=n;};
const sophie='Sophie Taylor · 48214', liam='Liam Wilson · 48213';
const newAddress='5 Ironbark Glen Crescent';
const queued=()=>t('Nothing has been assigned yet.','尚未指派。');
function place(){
 const n=s.step,final=n===3,g=s.gap;
 const prompts=[
 [t('Where should S0170061 go?','S0170061 要排在哪一站？'),t('Choose Sophie’s afternoon run. You’ll see the available positions before you commit.','選擇 Sophie 的下午班，先查看可以插入的位置。')],
 [t('Choose a gap between stops','選擇要插入的位置'),t('Add the order after stop 2. Compare the addresses on either side.','把訂單加在第 2 站之後，核對前後兩站的地址。')],
 [t('Check the new stop','核對新增的站點'),t('Assign now for this order only, or add it to a draft to plan another change.','只要指派這一筆，就按「立即指派」。還要調整其他訂單，請先加入草稿。')],
 [t('The order is on Sophie’s run','訂單已排入 Sophie 的運送計劃'),t('Match the order number and stop to the confirmation. Which stop now follows it?','核對指派結果中的訂單編號和站次。下一站是哪裡？')]
 ];
 const left=panel(t('Unallocated Orders','未分配訂單'),t('NSW PM · Afternoon','NSW PM · 下午班'),
 final?item('S0170062','100 Bluewattle Crescent'):
 item('S0170061',newAddress+' · North Ryde','selected')+(!n?actions(ch('choose',t('Choose Sophie · 48214','選擇 Sophie · 48214'),true)):'')+item('S0170062','100 Bluewattle Crescent'));
 const a=['150 Bluewattle Lane','33 Saltbush Rise Lane','12 Gumflower Lane','2 Tallowridge Lane'];
 const route=a.map((place,i)=>stop(i+1+(final&&i>=g?1:0),place)+
  (n===1&&i<3?actions(ch('gap'+(i+1),t('+ Add after stop ','＋ 加在第 ')+(i+1)+t('',' 站之後'),i===1)):'')+
  (n>=2&&i+1===g?item((final?t('Stop ','第 ')+(g+1)+t('',' 站'):t('Proposed stop','建議新增站點'))+' · S0170061',newAddress,final?'ok':'selected'):'')).join('');
 const middle=panel(sophie,t('NSW PM · Route excerpt','NSW PM · 部分站點'),route);
 const right=panel(final?t('Confirmed','指派結果'):t('Changes','變更'),final?t('Practice receipt','練習結果'):queued(),
 !n?item(t('Choose a run sheet','選擇運送計劃'),t('You can check the route before assigning.','指派前可先確認路線。'),'note'):
 n===1?item('S0170061 → Sophie',t('Choose a stop position.','選擇插入位置。'),'selected')+actions(back()):
 item('S0170061 → Sophie',final?t('Assigned · Stop ','已指派 · 第 ')+(g+1)+t('',' 站'):t('After stop ','排在第 ')+g+t(' · Before stop ',' 站之後，第 ')+(g+1)+t('',' 站之前'),final?'ok':'selected')+
 (final?'':actions(ch('now',t('Assign now','立即指派'),true),ch('stage',t('Add to draft','加入草稿')),back())),'results');
 return [...prompts[n],left+middle+right];
}
function transfer(){
 const n=s.step,move=s.scanned===true,done=n===5;
 const prompts=[
 [t('Choose only what needs to move','只選需要改派的訂單'),t('Sophie cannot finish her run. Start with S0170024. Nothing is preselected.','Sophie 無法跑完這一趟。先勾選 S0170024，系統不會自動全選。')],
 [t('Can a driver already on the road help?','已出車的司機可以接手嗎？'),t('Choose Liam. He’s heading to stop 3 in Baulkham Hills. That stop stays next.','選擇已出車的 Liam。他正前往第 3 站 Baulkham Hills。這一站不會變動。')],
 [t('What about the scanned order?','已掃描的訂單怎麼處理？'),t('S0170025 was scanned at the warehouse. Keep it with Sophie, or arrange a handover to Liam. The original scan stays on record either way.','S0170025 已在倉庫掃描。可交由 Sophie 繼續配送，也可安排交接給 Liam。兩種做法都會保留原始掃描紀錄。')],
 [t('Confirm where the goods are','確認貨物在哪裡'),t('In this exercise the goods are at Oakfield Depot. Plan pickup after stop 3. Liam still needs to confirm collection.','本次練習的貨物仍在 Oakfield 倉庫。安排 Liam 在第 3 站後到倉庫取貨。實際取貨時仍須由他確認。')],
 [t('Check who will take each order','核對每筆訂單由誰配送'),t('Compare the stops after pickup. Stop 3 and the pickup stay in place. Assigning does not confirm collection.','比較取貨後的配送順序。第 3 站和取貨地點不變，指派也不等於已取貨。')],
 [t('Assigned. Pickup still pending.','已指派，尚待取貨'),t('Which orders stayed with Sophie? What evidence would tell you Liam has collected the goods?','哪些訂單仍由 Sophie 配送？你會看什麼紀錄，確認 Liam 已取貨？')]
 ];
 const first=n>0,ids=move?'S0170024 · S0170025':'S0170024';
 const left=panel(sophie,done?t('Original run · assignment results','原運送計劃 · 改派結果'):t('Orders on this run · excerpt','部分配送訂單'),item('S0170024',first?(done?t('Assigned to Liam','已改派給 Liam'):t('Selected','已勾選')):t('Ready at Oakfield Depot','貨物在 Oakfield 倉庫，待取貨'),first?'selected':'item')+(!n?actions(ch('pick',t('Select S0170024','勾選 S0170024'),true)):'')+
 item('S0170025',move?(done?t('Assigned to Liam · Warehouse scan retained','已改派給 Liam · 保留倉庫掃描紀錄'):t('Warehouse scan retained · Handover proposed','保留倉庫掃描紀錄 · 待確認交接')):t('Scanned at warehouse · Stays with Sophie','倉庫已掃描 · 仍由 Sophie 配送'),n===2?'warning':'item')+item('S0170029',t('On hold · Cannot move','暫停處理 · 無法改派'))+item('S0170026, 27, 28, 30',t('Not selected · Stay with Sophie','未勾選 · 仍由 Sophie 配送')));
 // Run 48213: two visits recorded, including a damaged item at Seven Hills.
 // Only reorder the work after the protected approach and depot collection.
 const remaining=[
  ['Castle Hill','5 Banksia Vale Lane'],
  ['Epping','16 Paperbark Gate Lane'],
  ['Eastwood','90 Ironbark Glen Lane']
 ];
 const deliveries=[['Parramatta','150 Bluewattle Lane · S0170024']];
 if(move)deliveries.push(['Rydalmere','33 Saltbush Rise Lane · S0170025']);
 const later=n<4?remaining:[...deliveries,...(s.replan?[...remaining].reverse():remaining)];
 const middle=panel(liam,t('On route · NSW AM1','配送中 · NSW AM1'),
  stop(1,'Prospect','4 Wattlebank Circuit · '+t('Delivered','已送達'))+
  stop(2,'Seven Hills','77 Wattleleaf Lane · S0170044 '+t('not delivered (damaged)','未送達（商品破損）'))+
  stop(3,'Baulkham Hills','21 Redgum Reach Lane · '+t('Next stop · Protected','即將抵達 · 不可變更'))+
  (n===1?actions(ch('receive',t('Choose Liam · On route','選擇 Liam · 配送中'),true)):'')+
  (n>=4?stop(4,t('Pickup · Oakfield Depot','取貨 · Oakfield 倉庫'),ids):'')+
  later.map(([place,note],i)=>stop((n>=4?5:4)+i,place,note)).join(''));
 const keep=t('Keep existing stop order','保留原有站點順序');
 const replan=t('Replan remaining stops','重新安排後續站點');
 const choice=(key,name,active)=>'<button type="button" data-action="'+key+'" aria-pressed="'+active+'">'+(active?'✓ ':'')+name+'</button>';
 const plan=done?item(s.replan?replan:keep):actions(choice('preserve',keep,!s.replan),choice('replan',replan,s.replan))+
  item(t('Recommendation: keep existing stop order','建議保留原有站點順序'),t('Liam is already on the road. Keep Castle Hill, Epping and Eastwood in that order.','Liam 已出車。建議依原順序前往 Castle Hill、Epping 和 Eastwood。'),'note');
 let work='';
 if(n<2) work=item(t('Selected orders','已選訂單'),first?'S0170024':t('None','尚未勾選'),'note');
 if(n===2) work=item('S0170025',t('If you keep this order with Sophie, only S0170024 moves.','如果這筆訂單仍由 Sophie 配送，就只會改派 S0170024。'),'warning')+actions(ch('keep',t('Keep with Sophie','仍由 Sophie 配送')),ch('handover',t('Arrange handover','安排交接')));
 if(n===3) work=item(t('Override scan restriction','例外改派已掃描的訂單'),t('Reason: Sophie cannot finish. The original warehouse scan stays in the history. Liam must confirm collection.','原因：Sophie 無法完成配送。保留原本的倉庫掃描紀錄，Liam 取貨時仍須確認。'),'warning')+actions(ch('depot',t('Plan depot pickup','安排到倉庫取貨'),true));
 if(n>=4) work=item('Sophie → Liam',ids,done?'ok':'selected')+item(move?t('2 orders · Original scan kept','2 筆訂單 · 已保留原始掃描紀錄'):t('1 order · S0170025 stays with Sophie','1 筆訂單 · S0170025 仍由 Sophie 配送'),t('S0170029 remains on hold.','S0170029 仍暫停處理。'))+
 plan+(done?item(t('Waiting for Liam','等待 Liam 取貨'),t('No pickup receipt yet.','尚未收到取貨確認。'),'warning'):actions(ch('send',move?t('Assign 2 orders','指派 2 筆訂單'):t('Assign 1 order','指派 1 筆訂單'),true)));
 const right=panel(done?t('Practice receipt','練習結果'):t('Change Driver','更換司機'),done?t('Liam · Run sheet 48213','Liam · 運送計劃 48213'):queued(),work+(n&&!done?actions(back()):''),'results');
 return [...prompts[n],left+middle+right];
}
function batch(){
 const g=s.gap||2,added=s.step>=1,ready=s.a==='ready'&&s.b==='ready',review=s.step===2,done=s.step===3;
 const status=k=>({draft:t('Draft','草稿'),working:t('Checking route…','正在檢查路線…'),ready:t('Ready to review','可供檢查'),saved:t('Assigned','已指派'),discarded:t('Draft discarded','已捨棄草稿')})[s[k]];
 const names={a:'Sophie · 48214',b:'Noah · 48400'};
 const desc={a:'S0170061 · '+t('After stop ','排在第 ')+g+t('',' 站之後'),b:'S0170062 · '+t('After stop 1','排在第 1 站之後')};
 const pending=['a','b'].filter(k=>s[k]==='ready');
 const discarded=['a','b'].some(k=>s[k]==='discarded');
 const discardedText=t('Draft discarded. Order still unallocated.','已捨棄草稿，訂單仍未分配。');
 const partial=(review||done)&&pending.length===1;
 const qty=pending.filter(k=>s['checked'+k.toUpperCase()]).length;
 const card=k=>s[k]==='discarded'?item(desc[k].split(' · ')[0],discardedText,'note'):item(names[k]+' · '+status(k),desc[k],s[k]==='saved'?'ok':'selected');
 const left=panel(t('Orders in this exercise','本次練習的訂單'),t('NSW PM · Two separate runs','NSW PM · 兩趟獨立的運送計劃'),item('S0170061',s.a==='discarded'?discardedText:desc.a.split(' · ')[1]+' · Sophie')+item('S0170062',s.b==='discarded'?discardedText:'100 Bluewattle Crescent'+(added?' · Noah':''))+
 (!added?actions(ch('second',t('Add to Noah’s draft','加入 Noah 的草稿'),true)):''));
 const mid=panel(t('Route checks','路線檢查'),t('Each run has its own result.','每趟運送計劃都有各自的結果。'),card('a')+(added?card('b'):'')+
 (!review&&!done&&added?actions(ch('overlap',t('Try adding S0170061 to Noah','試著把 S0170061 也加給 Noah'))):'')+
 (s.clash?item(t('Already in Sophie’s draft','已在 Sophie 的草稿中'),t('S0170061 cannot be in two runs. Neither draft changed.','同一筆訂單不能重複指派，兩份草稿都沒有變更。'),'warning'):''));
 const choose=k=>{
  const selected=s['checked'+k.toUpperCase()];
  return actions('<button type="button" data-action="check'+k+'" aria-pressed="'+selected+'">'+(selected?'✓ ':'')+names[k]+'</button>',ch('drop'+k,t('Discard draft for ','捨棄草稿 ')+desc[k].split(' · ')[0]));
 };
 const instructions=!qty?t('Select at least one run to assign.','請至少勾選一趟運送計劃才能指派。'):
   discarded?t('Review the remaining draft. The discarded order stays unallocated.','核對剩餘草稿，已捨棄的訂單仍未分配。'):
   partial?t('Only the remaining draft can be assigned. The confirmed run will not be sent again.','只能指派剩下的草稿。已確認的運送計劃不會重複送出。'):
   qty===2?t('Both runs are already selected. Check each stop, or deselect a run to leave it in draft.','兩趟都已勾選。請核對站點順序，或取消勾選要保留在草稿中的運送計劃。'):
   t('One run is selected. The other will stay in draft.','已勾選一趟，另一趟將留在草稿中。');
 if(s.drop){
   const id=desc[s.drop].split(' · ')[0];
   return [t('Discard this draft?','確定捨棄這份草稿？'),t('Only this draft will be discarded. The order stays unallocated.','只會捨棄這份草稿，訂單仍未分配。'),
     left+mid+panel(id,names[s.drop],actions(ch('cancelDrop',t('Keep draft','保留草稿')),ch('confirmDrop',t('Discard draft','捨棄草稿'))),'results')];
 }
 const receipt=k=>s[k]==='discarded'?card(k):item(names[k],desc[k]+' · '+(s[k]==='saved'?t('Confirmed','已確認'):t('Not submitted · Preview kept','未送出 · 已保留路線預覽')),s[k]==='saved'?'ok':'note');
 const right=panel(done?t('Assignment results','指派結果'):t('Review and assign','檢查並指派'),
  done?t('Check the result for each run','逐一確認每趟指派結果'):discarded?t('One draft remains','剩下一份草稿'):partial?t('One run already confirmed','已有一趟確認指派'):queued(),
  done?['a','b'].map(receipt).join('')+(partial?actions(ch('resume',t('Review remaining draft','核對剩下的草稿'),true)):''):
  review?item(t('Select what to assign','選擇要指派的項目'),t('Each run is checked separately. If a result is unclear, check its status before retrying.','系統會逐趟確認。若結果不明，請先查詢狀態，再決定是否重試。'),'note')+
    pending.map(choose).join('')+actions(qty?ch('commit',t('Assign selected (','指派已選項目（')+qty+t(')','）'),true):'',discarded?'':back()):
  ready?actions(ch('review',t('Review 2 changes','檢查 2 項變更'),true)):item(t('No changes sent','尚未送出變更'),added?t('Review is available when both routes are ready.','兩趟路線都檢查完畢後，即可核對變更。'):t('Add the second order to check both routes.','加入第二筆訂單後，系統會自動檢查兩趟路線。'),'note'),'results');
 const hint=done&&discarded?t('Discarded orders remain unallocated. Check each result below.','已捨棄草稿的訂單仍未分配，請逐筆核對結果。'):done?(partial?t('One assignment is confirmed. Review the other draft when you are ready.','已確認一筆指派。可繼續核對另一筆草稿。'):t('Both changes are confirmed. Which driver received each order?','兩筆指派皆已確認。兩筆訂單分別由誰配送？')):
  review?instructions:ready?t('Compare both previews. Review does not send them.','核對兩趟路線。這一步還不會送出變更。'):!added?t('Sophie’s change is staged. Add a second order to Noah’s run.','已暫存 Sophie 的變更。再將另一筆訂單加入 Noah 的運送計劃。'):t('Both routes are being checked. An order can only go on one run.','系統正在檢查兩趟路線，同一筆訂單只能排入其中一趟。');
 return [done?t('Check each result','逐一核對指派結果'):review?t('Review selected runs','核對已選的運送計劃'):t('Plan two changes together','一起規劃兩筆變更'),hint,left+mid+right];
}
// Sample readbacks only. Do not offer Assign until the affected draft has been reviewed.
const scenarios=['stock','changed','unknown','conflict','unavailable','route','offline'];
function recover(){
 const {step:n,kind}=s,done=n===4;
 const left=panel(t('Original draft','原始草稿'),t('Two orders · NSW PM','2 筆訂單 · NSW PM'),item('S0170061 · Sophie',newAddress)+item('S0170062 · Noah','100 Bluewattle Crescent'));
 const screen=(hint,checks,controls,heading=queued())=>[
   t('What changed before confirmation?','確認前發生了什麼變化？'),hint,left+
   panel(t('Order check','核對訂單'),t('Practice scenarios','練習情境'),checks)+
   panel(t('Results','結果'),heading,controls,'results')
 ];
 const next=(key,en,tw)=>actions(ch(key,t(en,tw),true));
 if(!n){
  const options=[
   t('Out of stock','庫存不足'),t('Address changed','地址已變更'),t('Confirmation delayed','尚未收到指派結果'),
   t('Assigned by someone else','其他人已指派'),t('Driver unavailable','司機無法出勤'),
   t('Route changed','路線異動'),t('Connection lost','連線中斷')
  ];
  return screen(t('Choose a situation and check which changes can still go ahead.','選擇一個情境，確認哪些變更可以繼續。'),
   actions(...scenarios.map((key,i)=>ch(key,options[i],i===0))),
   item(t('Choose an example','選擇練習情境'),t('Restart this example to try a different situation.','按「重新練習」可改選其他情境。'),'note'),
   t('Two proposed changes','兩筆待確認的變更'));
 }
 const confirmed=item('S0170061 → Sophie',t('Confirmed. Do not send again.','已確認，不必重送。'),'ok');
 const keep=item('S0170062 → Noah',t('Unaffected · Preview kept.','未受影響 · 已保留路線預覽。'),'note');
 const stale=(message,controls)=>screen(message,item('S0170061',t('Previous preview no longer valid','原路線預覽已失效'),'warning')+keep,controls);
 const exclude=ch('exclude',t('Remove from draft','從草稿移除'));
 const check=t('Check before retrying','重試前先確認結果');
 if(kind==='unknown'){
  return screen(done?t('Both assignments are confirmed.','兩筆指派皆已確認。'):t('No receipt is not a rejection. Check the result before sending anything again.','未收到確認不代表指派失敗。先查詢結果，避免重複送出。'),
   confirmed+item('S0170062 → Noah',done?t('Confirmed on readback. No retry needed.','查詢後確認已指派，不必重送。'):t('No receipt yet.','尚未收到確認。'),done?'ok':'warning'),
   done?item(t('Both assignments confirmed','兩筆指派皆已確認'),t('No duplicate assignment.','沒有重複指派。'),'ok'):next('status','Check status','查詢指派結果'),done?t('Practice receipt','練習結果'):check);
 }
 if(kind==='offline'&&n<2){
  const connected=s.connected;
  return screen(connected?t('Reconnected. Check both orders before sending anything else.','已重新連線。繼續前，請先查詢兩筆訂單的指派結果。'):t('The connection dropped during assignment. Reconnect before retrying.','指派時連線中斷。請先重新連線。'),
   item('S0170061 · S0170062',t('Draft retained. Assignment status unknown.','已保留草稿，尚未確認指派結果。'),'warning'),
   connected?next('readback','Check assignment status','查詢指派結果'):next('reconnect','Reconnect','重新連線'),check);
 }
 if(n===1){
  if(kind==='conflict')return stale(t('Another dispatcher assigned S0170061. Refresh this order to avoid a duplicate.','其他調度人員已指派 S0170061。請更新這筆訂單，避免重複指派。'),next('syncOrder','Refresh order','更新訂單資料'));
  if(kind==='route')return stale(t('Route changed on Sophie’s run. Recalculate only her route.','Sophie 的路線已變更，只需重新計算她的路線。'),next('recalculate','Recalculate Sophie’s route','重新計算 Sophie 的路線'));
  if(kind==='unavailable')return stale(t('Sophie is unavailable. Noah can take both orders on his afternoon run.','Sophie 無法出勤。Noah 的下午班可配送這兩筆訂單。'),actions(ch('replace',t('Choose Noah · 48400','選擇 Noah · 48400'),true),exclude));
  if(kind==='changed')return stale(t('Address changed. Refresh the order or remove it from this draft.','地址已變更。請更新訂單或從這份草稿移除。'),actions(ch('refresh',t('Refresh order','更新訂單資料'),true),exclude));
 }
 const offline=kind==='offline',single=offline||kind==='conflict'||kind==='stock'||s.dropped;
 const detail=s.dropped?t('Removed from this draft only.','只從這份草稿移除，訂單仍保留。'):
  kind==='stock'?t('Out of stock. Excluded from this assignment only. The order was not deleted.','已缺貨，這次不會指派。訂單仍保留在系統中。'):
  kind==='conflict'?t('Assigned by another dispatcher. Removed from this draft.','已由其他調度人員指派，已從本次草稿移除。'):
  kind==='route'?t('Sophie · 48214 · After stop 3 instead of stop 2','Sophie · 48214 · 從第 2 站後改為第 3 站後'):
  kind==='unavailable'?t('Noah · 48400 · After S0170062','Noah · 48400 · 排在 S0170062 之後'):
  t('Sophie · 48214 · Updated address: 9 Ironbark Glen Crescent.','Sophie · 48214 · 新地址：9 Ironbark Glen Crescent。');
 const checks=offline?confirmed+item('S0170062 → Noah',done?t('Confirmed after reconnect.','重新連線後已確認。'):t('Not submitted · Draft restored.','尚未送出，已還原草稿。'),'note'):
  item('S0170061',detail,single?'note':'selected')+(kind==='unavailable'&&!single?item('S0170062 → Noah',t('Still after stop 1. New preview includes both orders.','仍排在第 1 站後，新路線預覽包含兩筆訂單。'),'note'):keep);
 const summary=single?'S0170062 → Noah':kind==='unavailable'?'Noah · 48400 · S0170062 → S0170061':'S0170061 → '+detail+' · S0170062 → Noah';
 const heading=done?t('Practice receipt','練習結果'):offline?t('One assignment confirmed','已確認一筆指派'):queued();
 if(n<3)return screen(single?t('Only S0170062 remains in this draft.','這份草稿只剩 S0170062。'):t('Check the updated route before assigning.','指派前請核對更新後的路線。'),checks,
  single?next('remain','Review remaining order','檢查剩下的訂單'):next('redo','Review updated route','核對更新後的路線'),heading);
 return screen(done?t('Check the receipt against the orders you chose.','對照原本要指派的訂單，核對指派結果。'):t('Check the orders and driver before assigning.','指派前請核對訂單和司機。'),checks,
  item(summary,done?t('Confirmed','已確認'):t('Ready to assign','可以指派'),done?'ok':'selected')+
  (done?'':next('final',single?'Assign 1 order':'Assign 2 orders',single?'指派 1 筆訂單':'指派 2 筆訂單')),heading);
}
// Only the fixed two-run exercise is resumable. Never persist real order data.
const batchKey='carrier-practice:two-runs:v1';
let lastBatch=null;
function rememberBatch(){
 const {step,gap,a,b,checkedA,checkedB,clash}=s;
 lastBatch={step,gap,a,b,checkedA,checkedB,clash:!!clash};
 try {sessionStorage.setItem(batchKey,JSON.stringify(lastBatch));} catch {}
}
function continueChecks(){
 const owner=s;
 for(const key of ['a','b']){
  if(owner[key]!=='working')continue;
  setTimeout(()=>{
   if(s!==owner||s[key]!=='working')return;
   s[key]='ready';
   render(s.a==='ready'&&s.b==='ready');
  },key==='a'?2700:1300);
 }
}
function openExample(next,gap=0){
 task=next;
 reset();
 if(task!=='batch')return;
 s.gap=gap;
 let entry=lastBatch;
 if(!entry)try {entry=JSON.parse(sessionStorage.getItem(batchKey));} catch {}
 if(!entry)return;
 const {step,gap:position,a,b,checkedA,checkedB,clash}=entry;
 if(![0,1,2,3].includes(step)||![0,1,2,3].includes(position)||
    ![checkedA,checkedB,clash].every(v=>typeof v==='boolean'))return;
 const states=[a,b];
 if(step===0&&(gap||!states.every(v=>v==='draft')))return;
 if(step===1&&!states.every(v=>v==='working'||v==='ready'))return;
 if(step>=2&&!states.every(v=>['ready','saved','discarded'].includes(v)))return;
 if(step===2&&!states.includes('ready')||step===3&&states.includes('ready')&&!states.includes('saved'))return;
 Object.assign(s,{step,gap:position,a,b,checkedA,checkedB,clash});
 if(step===1)continueChecks();
}
function render(focus=true){
 if(task==='batch')rememberBatch();
 document.documentElement.lang=zh?'zh-TW':'en';
 const [title,hint,columns]=({place,transfer,batch,recover})[task]();
 const url=new URL(location.href);url.searchParams.set('task',task);url.searchParams.set('lang',zh?'zh-TW':'en');history.replaceState(null,'',url);
 root.innerHTML='<header><img alt="SenditGo" src="../brand/logo.svg"><span class="tag">'+t('Carrier demo · Practice only','車隊展示版 · 操作練習')+'</span>'+ch('lang',zh?'English':'繁體中文')+'<a href="../run-management/order-management/?lang='+(zh?'zh-TW':'en')+'">'+t('Exit practice','離開練習')+'</a></header><div class="wrap"><div class="tools"><h1>'+t('Order Management','訂單管理')+'</h1><nav>'+modes.map((k,i)=>'<button data-action="'+k+'" aria-pressed="'+(task===k)+'">'+names()[i]+'</button>').join('')+'</nav></div><div class="coach"><div role="status" aria-live="polite"><strong>'+title+'</strong><p>'+hint+'</p></div>'+ch('again',t('Restart example','重新練習'))+'</div><div class="grid">'+columns+'</div><footer>'+t('Design preview. Each example uses sample data. Assign together keeps your progress in this tab until you restart that example. No driver or real order is affected.','設計預覽，僅供練習。「一起指派」會在此分頁保留進度，直到你重新練習該情境，不會變更實際訂單或通知司機。')+'</footer></div>';
 if(focus){const next=root.querySelector('.focus')||root.querySelector('.results button[data-action^=check]')||root.querySelector('.results button:not([data-action=back])')||root.querySelector('.coach button');next.focus({preventScroll:true});if(next.getBoundingClientRect().bottom>innerHeight||next.getBoundingClientRect().top<0)next.scrollIntoView({block:'center'});}
}
function handle(k){
 if(modes.includes(k)){if(task===k)return;openExample(k);}
 else if(k==='lang')zh=!zh;
 else if(k==='again')reset();
 else if(k==='back'){if(task==='batch'&&s.step===2&&(s.a==='saved'||s.b==='saved'))go(3);else if(task==='transfer'&&s.step===4){s.replan=false;s.scanned=null;go(2);}else {if(task==='transfer')s.scanned=null;go(s.step-1);}}
 else if(task==='place'){
  if(k==='choose')go(1);
  if(k.startsWith('gap')){s.gap=Number(k.slice(-1));go(2);}
  if(k==='now')go(3);
  if(k==='stage'){openExample('batch',s.gap);}
 }else if(task==='transfer'){
  if(k==='pick')go(1);
  if(k==='receive')go(2);
  if(k==='keep'){s.scanned=false;go(4);}
  if(k==='handover'){s.scanned=true;go(3);}
  if(k==='depot')go(4);
  if((k==='preserve'||k==='replan')&&s.step===4)s.replan=k==='replan';
  if(k==='send'&&s.step===4)go(5);
 }else if(task==='batch'){
  if(s.drop){
   if(k==='confirmDrop'){
    s[s.drop]='discarded';
    s['checked'+s.drop.toUpperCase()]=false;
    if(![s.a,s.b].includes('ready'))go(3);
   }
   delete s.drop;
  }else if(s.step===2&&(k==='dropa'||k==='dropb')&&s[k.at(-1)]==='ready')s.drop=k.at(-1);
  if(k==='second'&&s.step===0){
   go(1);
   s.a=s.b='working';
   continueChecks();
  }
  if(k==='overlap'&&s.step===1)s.clash=true;
  if(k==='review'&&s.step===1&&s.a==='ready'&&s.b==='ready'){s.clash=false;go(2);}
  if(k==='resume'&&s.step===3&&(s.a==='ready'||s.b==='ready')){
   s.checkedA=s.a==='ready';s.checkedB=s.b==='ready';go(2);
  }
  if(k==='checka'&&s.step===2&&s.a==='ready')s.checkedA=!s.checkedA;
  if(k==='checkb'&&s.step===2&&s.b==='ready')s.checkedB=!s.checkedB;
  if(k==='commit'&&s.step===2){
   const selected=['a','b'].filter(key=>s[key]==='ready'&&s['checked'+key.toUpperCase()]);
   if(!selected.length)return;
   for(const key of selected)s[key]='saved';
   go(3);
  }
 }else{
  if(s.step===0&&scenarios.includes(k)){s.kind=k;go(1);}
  else if(s.step===1){
   if(s.kind==='offline'&&k==='reconnect')s.connected=true;
   if(s.kind==='offline'&&s.connected&&k==='readback')go(2);
   if(s.kind==='unknown'&&k==='status')go(4);
   if(s.kind==='stock'&&k==='remain')go(3);
   if(s.kind==='conflict'&&k==='syncOrder'||s.kind==='route'&&k==='recalculate'||
      s.kind==='unavailable'&&k==='replace'||s.kind==='changed'&&k==='refresh')go(2);
   if(['changed','unavailable'].includes(s.kind)&&k==='exclude'){s.dropped=true;go(2);}
  }else if(s.step===2&&(k==='remain'||k==='redo'))go(3);
  else if(s.step===3&&k==='final')go(4);
 }
 render();
}
root.addEventListener('click',e=>{const button=e.target.closest('button[data-action]');if(button&&root.contains(button)&&!button.disabled)handle(button.dataset.action);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')root.querySelector('header a').click();});
openExample(task);render(false);
