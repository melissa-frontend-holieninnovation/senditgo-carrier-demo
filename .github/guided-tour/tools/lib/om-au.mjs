import {patchRun} from './active-run.mjs';
import {patchActiveEdit} from './active-edit.mjs';
export function activeHandover(receiver,from,moving,say) {
  if(!receiver?.runSheet || !moving(receiver.runSheet)) return '';
  return from
    ? say('On route. Arrange a handover before delivery. Assign does not confirm collection.', '司機已出車，配送前請先安排交接。指派不代表已取貨。')
    : say('On route. Arrange pickup before delivery. Assign does not confirm collection.', '司機已出車，請先安排取貨再配送。指派不代表已取貨。');
}
export function assignmentReceipt(change,affected,zh,active) {
  const run=affected.find(item=>item.key===change.toKey)||affected.at(-1);
  const sheet=run?.runSheetId ? (zh?' · 運送計劃 ':' · Run Sheet ')+run.runSheetId:'';
  const detail=active ? (zh?'。請另行確認司機是否已收到更新及取貨。':'. Check the driver’s acknowledgement and pickup separately.'):'';
  return ' '+change.orderIds.join(', ')+sheet+detail;
}
// Pinned Carrier demo only. The two exception IDs match the Express scenario.
// A decision applies to one draft/receiver only. No change to the transport,
// original warehouse scan or receipt. The dispatcher cannot confirm physical pickup.
export function needsScanReview(draft) {
  return Boolean(draft?.from && draft.ids.includes('S0170025') && !draft.scanOverride);
}
export function scanChoice(draft, move) {
  if (move) return {...draft,scanOverride:true};
  const ids = draft.ids.filter(id=>id !== 'S0170025');
  return ids.length ? {...draft,ids,gap:undefined,scanOverride:false} : null;
}

// Uses the same targets, protected gaps, route policy and confirmation as the
// map. A selector is an alternative to locating a specific pin, not a new plan.
function auReceivingRun(u,e,t,say,ls,Sl) {
  const receivers=e.targets.filter(item=>item.runSheet);
  const moving=sheet=>Sl(sheet)==='in_progress';
  const select=(label,id,placeholder,options,choose)=>u.jsxs('label',{
    className:'om-placement-field',children:[label,u.jsxs('select',{
      'data-testid':id,value:id==='om-position-by-address'&&t.gap
        ? JSON.stringify([t.gap.afterStopId,t.gap.beforeStopId]):'',disabled:e.busy,onChange:event=>choose(event.target.value),
      children:[u.jsx('option',{value:'',disabled:true,children:placeholder}),options]
    })]
  });
  return u.jsxs(u.Fragment,{children:[
    !e.active&&receivers.length>0&&select(say('Receiving run','接手的配送趟次'),'om-receiving-run',
      say('Choose a run or select a route on the map','選擇配送趟次，或點選地圖上的路線'),
      receivers.map(y=>u.jsx('option',{value:y.key,children:ls(y.driver.name)+' · '+y.runSheet.id+
        (moving(y.runSheet)?say(' · On route',' · 配送中'):'')},y.key)),e.choose),
    !t.from&&e.active?.runSheet&&e.gaps.length>0&&select(say('Stop position','插入站點的位置'),'om-position-by-address',
      t.gap?say(eM(t.gap,e.stops),s7(e.stops.find(v=>v.id===t.gap.afterStopId))+' 之後'):
        say('Choose a position by address','依地址選擇位置'),
      e.gaps.map((gap,i)=>u.jsx('option',{value:JSON.stringify([gap.afterStopId,gap.beforeStopId]),
        children:say('Position '+(i+1)+'. '+eM(gap,e.stops),
          '位置 '+(i+1)+' · '+s7(e.stops.find(v=>v.id===gap.afterStopId))+' 之後、'+s7(e.stops.find(v=>v.id===gap.beforeStopId))+' 之前')},i)),
      key=>{const gap=e.gaps.find(g=>JSON.stringify([g.afterStopId,g.beforeStopId])===key);if(gap)e.chooseGap(gap)}),
    (t.from||t.ids.length>1)&&u.jsx('p',{'data-testid':'om-selected-orders',children:t.ids.join(', ')}),
    e.active?.runSheet&&moving(e.active.runSheet)&&u.jsx('p',{'data-testid':'om-handover-notice',
      children:typeof carrierActive!=='undefined'&&carrierActive&&e.active.runSheet.id===48213
        ? say('Stop 1 complete · Stop 2 protected. '+(t.gap?'Collect at Oakfield Depot '+eM(t.gap,e.stops).replace('After','after')+'. Deliver after pickup.':'Choose where to collect at Oakfield Depot before delivery.')+' Assignment does not confirm driver acknowledgement or collection.',
          '第 1 站已完成，第 2 站不可變更。'+(t.gap?'在 '+s7(e.stops.find(stop=>stop.id===t.gap.afterStopId))+' 之後先到 Oakfield 倉庫取貨，再配送。':'請選擇到 Oakfield 倉庫取貨的位置。')+'指派不代表司機已回覆或取貨。')
        : activeHandover(e.active,t.from,moving,say)}),
    t.from&&e.active&&t.ids.includes('S0170025')&&u.jsxs('fieldset',{
      className:'om-placement-policy','data-testid':'om-scan-review',disabled:e.busy,children:[
        u.jsx('legend',{children:say('S0170025 · Scanned at warehouse','S0170025 · 已在倉庫掃描')}),
        u.jsx('button',{type:'button','data-testid':'om-keep-scanned',className:'om-placement-link',
          onClick:()=>e.chooseScan(false),children:say('Keep with current driver','仍由原司機配送')}),
        t.scanOverride?u.jsx('p',{role:'status',children:say('Move S0170025. Original scan retained. Handover not confirmed.','改派 S0170025，保留原始掃描紀錄。貨物交接尚未確認。')}):
          u.jsx('button',{type:'button','data-testid':'om-override-scan',className:'om-placement-link',
            onClick:()=>e.chooseScan(true),children:say('Override and move S0170025','例外改派 S0170025')})
      ]})
  ]});
}

export function patchOM(source) {
  const check=condition=>{if (!condition) throw new Error('OM source drift: check the native placement flow')};
  for(const guard of ['kt.getState().confirmLinkedChanges([c3(r,T.key)],q)','G.legsOnly:G.replan','function Sl(e)','function $8e(e,t,n)','tr.simulate(j)']) check(source.includes(guard));
  if(source.includes('om-receiving-run')){
    for(const marker of ['om-override-scan','om-stop-position','om-route-recommendation','needsScanReview(r)','needsScanReview(t)']) check(source.includes(marker));
    return patchActiveEdit(source);
  }
  function once(a,b){
    if(source.split(a).length!==2)throw Error('OM source drift: '+a.slice(0,60));
    source=source.replace(a,()=>b)
  }
  once('"data-testid":"om-board","data-view":k','"data-testid":"om-board","data-native-placement":"address","data-view":k');
  once('function $8e(e,t,n)', [needsScanReview,scanChoice,activeHandover,assignmentReceipt,auReceivingRun].map(String).join(';')+';function $8e(e,t,n)');
  // Annotate only the receipt returned by the native confirmation path.
  once('function OT(e,t){var a;', 'function OT(e,t){var a;const detail=()=>assignmentReceipt(e,t,/^zh/i.test(new URLSearchParams(location.search).get("lang")||document.documentElement.lang),!!fx(tr.getWorld(),e.toKey)?.planStartTime);');
  once('sentence:`${r} added to ${o[0]}.`','sentence:`${r} added to ${o[0]}.`+detail()');
  once('sentence:`${r} moved from ${o[0]} to ${o[1]}.`','sentence:`${r} moved from ${o[0]} to ${o[1]}.`+detail()');
  once('function FS(e,t,n,r,o=!1){const a=e.orders[t];','function FS(e,t,n,r,o=!1){if(heldReason(t))return heldReason(t);const a=e.orders[t];');
  once('return{draft:r,unavailable:k,removeUnavailable(q){','return{draft:r,chooseScan(move){if(!r||p.current||!r.from||!r.ids.includes("S0170025"))return;const next=scanChoice(r,move);if(!move)n?.("S0170025");l("");next?o(next):y()},unavailable:k,removeUnavailable(q){');
  once('!r||!T||!X||p.current)return;const q=Y=>a7(Y,r,t)','!r||!T||!X||p.current||needsScanReview(r))return;const q=Y=>a7(Y,r,t)');
  once('o({...r,to:q,targetRevision:', 'o({...r,to:q,scanOverride:false,targetRevision:');
  once('o({...r,to:q,gap:G?r.gap:void 0,sourceRevision:', 'o({...r,to:q,scanOverride:false,gap:G?r.gap:void 0,sourceRevision:');
  once('function R8e({p:e}){var l,c,i,p,v;', 'function R8e({p:e}){var l,c,i,p,v;const language=N_(state=>state.profile.language),zh=(new URLSearchParams(cd().search).get("lang")??language)==="zh-TW",say=(en,tw)=>zh?tw:en;');
  once('className:"om-placement-dock","aria-label":"Order placement"', 'className:"om-placement-dock",style:{maxHeight:"min(74%, 72dvh)",overflowY:"auto",overscrollBehavior:"contain"},"aria-label":say("Order placement","安排配送")');
  once('t.ids.length} orders`," · ",t.from?"From Run Sheet "+Rr(t.from):"Unallocated Orders"',
       't.ids.length}${say(" orders"," 筆訂單")}`," · ",t.from?say("From Run Sheet ","原運送計劃 ")+Rr(t.from):say("Unallocated Orders","未分配訂單")');
  once('!e.active&&e.targets.some(y=>y.runSheet)&&u.jsxs("p",{children:["Select a driver’s route label to place ",t.ids.length===1?"this order":"these orders","."]})','auReceivingRun(u,e,t,say,ls,Sl)');
  once('!t.gap&&u.jsxs("p",{children:["Select a ",u.jsx("strong",{children:"+"})," on the route between the stops you want."]})','t.from&&!t.gap&&u.jsxs("label",{className:"om-placement-field",children:[say("Stop position","插入站點的位置"),u.jsxs("select",{"data-testid":"om-stop-position",value:"",onChange:y=>e.chooseGap(e.gaps[Number(y.target.value)]),disabled:e.busy,children:[u.jsx("option",{value:"",disabled:true,children:say("Choose a position or select + on the route","選擇位置，或點選路線上的 ＋")}),e.gaps.map((y,i)=>u.jsx("option",{value:String(i),children:say(eM(y,e.stops),s7(e.stops.find(w=>w.id===y.afterStopId))+" 之後、"+s7(e.stops.find(w=>w.id===y.beforeStopId))+" 之前")},i))]})]})');
  once('disabled:!e.ready||e.busy,onClick:()=>void e.apply(),"data-testid":"om-placement-apply"','disabled:!e.ready||e.busy||needsScanReview(t),onClick:()=>void e.apply(),"data-testid":"om-placement-apply"');
  once('e.busy?"Applying…":(v=t.to)!=null&&v.startsWith("idle-")?"Create run sheet":"Apply changes"', 'e.busy?say("Assigning…","指派中…"):(v=t.to)!=null&&v.startsWith("idle-")?say("Create run sheet","建立運送計劃"):say("Assign","指派")');
  once('"Optimise affected routes"]})]}),e.previews.length', 'say("Replan remaining stops","重新規劃剩餘站點")] }),u.jsx("p",{"data-testid":"om-route-recommendation",children:say("Recommended: keep the current stop order to minimise disruption.","建議保留原本的站點順序，減少對現有配送的影響。")})]}),e.previews.length');
  once('e.protection.reason," Choose a position after this stop."',
    'say(e.protection.reason+" Choose a position after this stop.","下一站已鎖定，預計 "+e.protection.eta+" 抵達。請選擇這一站之後的位置。")');
  once('" · ",eM(t.gap,e.stops)]','" · ",say(eM(t.gap,e.stops),s7(e.stops.find(w=>w.id===t.gap.afterStopId))+" 之後、"+s7(e.stops.find(w=>w.id===t.gap.beforeStopId))+" 之前")]');
  once('y.stops," ",y.stops===1?"stop":"stops"', 'y.stops," ",say(y.stops===1?"stop":"stops","站")');
  once('l7(y.distance)," km · ",l7(y.minutes)," min ",u.jsx("small",{children:"estimated"})',
    'l7(y.distance),say(" km · "," 公里 · "),l7(y.minutes),say(" min "," 分鐘"),u.jsx("small",{children:say("estimated","（預估）")})');
  const start=source.indexOf('function R8e({p:e})'),end=source.indexOf('function kZ(e,t,n)',start);
  check(start>0&&end>start);
  let dock=source.slice(start,end);
  for(const [en,tw] of Object.entries({
    'Shift · ':'班次 · ','Choose a route on the map':'選擇接手的路線','Choose a shift':'選擇班次','Review unavailable orders':'查看無法指派的訂單',
    'Review the new run sheet':'確認新的運送計劃','Review the route change':'確認路線變更','Choose a stop position':'選擇插入站點的位置',
    'Choose a driver':'選擇司機','No eligible routes':'沒有可指派的路線','Cancel':'取消','Remove':'從選取清單移除',
    'Remove unavailable orders from this selection to continue.':'請先從選取清單移除無法指派的訂單。','Change route':'更換路線',
    'Driver for a new run sheet':'選擇新運送計劃的司機','Choose driver':'選擇司機','First delivery after the depot':'離開倉庫後的第一站',
    'Selected position':'已選位置','Stop order':'站點順序','Keep existing stop order':'保留原本的站點順序','Refresh preview':'更新預覽'
  })){
    const label=JSON.stringify(en);
    check(dock.includes(label));
    dock=dock.replaceAll(label,()=>'say('+label+','+JSON.stringify(tw)+')');
  }
  return patchRun(patchActiveEdit(patchPreview(source.slice(0,start)+dock+source.slice(end))));
}
// No renaming protocol fields, action handlers or test hooks. This text-only pass deliberately does not call Assign for non-committing previews.
export function patchPreview(source){
const terms=[
["Simulate when they finish","refresh the preview when they finish"],["Simulate Again when","Refresh the preview when"],["Simulate Again to","Refresh the preview to"],["Simulate again before","Refresh the preview before"],
["The stop order changed after Simulate, so those results no longer apply. Simulate again to see distance and drive time.","The stop order changed. Refresh the preview to see distance and drive time."],
["The stop order changed after Simulate.","The stop order changed."],
["Simulate again to see distance and drive time.","Refresh the preview to see distance and drive time."],
["Simulate to see distance and drive time.","Preview the route to see distance and drive time."],
["Move a stop to simulate the new order.","Move a stop to preview the route."],
["This stop order was already simulated","This stop order is already in the preview"],
["Simulation result lost, please resimulate.","The route changed. Refresh the preview."],
["Please simulate first before assigning.","Wait until the route is ready before assigning."],
["This Run Sheet is simulating","This run sheet is updating"],
["This run sheet is simulating","This run sheet is updating"],
["Simulated results no longer apply","Route preview out of date"],
[" simulated result(s)"," route preview(s)"],
["simulated results","route previews"],
["Simulating...","Updating…"],
['"Simulating"','"Updating"'],
['"Simulated"','"Ready for review"'],
['"Simulate Again"','"Refresh preview"'],
['"Simulate"','"Preview route"'],
["after this result was simulated","after this preview was created"],
["The simulated route","The proposed route"],
["Legs the simulation could only estimate in a straight line","Legs with straight-line estimates"],
["Simulated route","Proposed route"],
["Dashed line = simulated route, not yet assigned","Dashed line = proposed route, not yet assigned"],
["Current contract · Group → Simulate → Assign","Group → Review → Assign"],
["Change Orders → Update → Results · no standalone Simulate","Change orders → Update → Results"]
];
for(const [a,b] of terms)source=source.split(a).join(b);return source
}
