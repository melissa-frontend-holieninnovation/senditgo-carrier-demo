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
  return Boolean(draft?.from && (draft.scanned || draft.ids.includes('S0170025')) && (!draft.scanOverride || typeof draft.scanAgain!=='boolean'));
}
export function scanChoice(draft, move, scanAgain=false) {
  if (move) return {...draft,scanOverride:true,scanAgain};
  const ids = draft.ids.filter(id=>id !== 'S0170025');
  return ids.length ? {...draft,ids,gap:undefined,scanOverride:false,scanAgain:undefined} : null;
}

// Uses the same targets, protected gaps, route policy and confirmation as the
// map. A selector is an alternative to locating a specific pin, not a new plan.
function auReceivingRun(u,e,t,say,ls,Sl) {
  const receivers=e.targets.filter(item=>item.runSheet);
  const moving=sheet=>Sl(sheet)==='in_progress';
  function gapLabel(gap,i){
    const after=e.stops.findIndex(stop=>stop.id===gap.afterStopId);
    const line=s7(e.stops[after]);
    if(e.active.runSheet.id===48213&&moving(e.active.runSheet)&&after>0){
      const pos=e.stops.slice(0,after+1).filter(stop=>stop.kind!=='warehouse').length;
      return say('After stop '+pos+' · '+line,'第 '+pos+' 站之後 · '+line);
    }
    return say('Position '+(i+1)+'. '+eM(gap,e.stops),
      '位置 '+(i+1)+' · '+line+' 之後、'+s7(e.stops.find(v=>v.id===gap.beforeStopId))+' 之前');
  }
  const select=(label,id,placeholder,options,choose)=>u.jsxs('label',{
    className:'om-placement-field',children:[label,u.jsxs('select',{
      'data-testid':id,value:id==='om-position-by-address'&&t.gap
        ? JSON.stringify([t.gap.afterStopId,t.gap.beforeStopId]):'',disabled:e.busy,onChange:event=>choose(event.target.value),
      children:[u.jsx('option',{value:'',disabled:true,children:placeholder}),options]
    })]
  });
  return u.jsxs(u.Fragment,{children:[
    !e.active&&receivers.length>0&&select(e.modal?say('To driver · existing run','接手司機 · 現有運送計劃'):say('Receiving run','接手的配送趟次'),'om-receiving-run',
      e.modal?say('Choose a driver','選擇司機'):say('Choose a run or select a route on the map','選擇配送趟次，或點選地圖上的路線'),
      receivers.map(y=>u.jsx('option',{value:y.key,children:ls(y.driver.name)+' · '+y.runSheet.id+
        (moving(y.runSheet)?say(' · On route',' · 配送中'):'')},y.key)),e.choose),
    !t.from&&e.active?.runSheet&&e.gaps.length>0&&select(say('Stop position','插入站點的位置'),'om-position-by-address',
      say('Choose a position by address','依地址選擇位置'),
      e.gaps.map((gap,i)=>u.jsx('option',{value:JSON.stringify([gap.afterStopId,gap.beforeStopId]),
        title:eM(gap,e.stops),children:gapLabel(gap,i)},i)),
      key=>{const gap=e.gaps.find(g=>JSON.stringify([g.afterStopId,g.beforeStopId])===key);if(gap)e.chooseGap(gap)}),
    t.ids.length>1&&u.jsx('p',{'data-testid':'om-selected-orders',children:t.ids.join(', ')}),
    e.active?.runSheet&&moving(e.active.runSheet)&&u.jsx('p',{'data-testid':'om-handover-notice',
      children:e.active.runSheet.id===48213&&((typeof carrierActive!=='undefined'&&carrierActive)||t.ids.includes('S0170025'))
        ? say('Pickup at Oakfield Depot → delivery', 'Oakfield 倉庫取貨 → 配送')
        : activeHandover(e.active,t.from,moving,say)}),
    t.from&&e.active&&(t.scanned||t.ids.includes('S0170025'))&&u.jsxs('fieldset',{
      className:'om-scan-options','data-testid':'om-scan-review',disabled:e.busy,children:[
        u.jsx('legend',{children:say('Scan at handover','交接掃描')}),
        [true,false].map(again=>u.jsxs('label',{children:[
          u.jsx('input',{type:'radio',name:'scan-choice','data-testid':again?'om-rescan':'om-override-scan',
            checked:!!t.scanOverride&&t.scanAgain===again,onChange:()=>e.chooseScan(true,again)}),
          again?say('Scan again','重新掃描'):say('No new scan required','不需重新掃描')
        ]},String(again))),
        u.jsx('small',{children:say('Original scans kept. Handover pending.','保留原掃描紀錄，待交接。')}),
        !t.replan&&t.ids.includes('S0170025')&&u.jsx('button',{type:'button','data-testid':'om-keep-scanned',className:'om-placement-link',
          onClick:()=>e.chooseScan(false),children:say('Keep with current driver','仍由原司機配送')})
      ]})
  ]});
}

// The release deliberately blanks the general scenario query. Read only
// explicit native example links without enabling private scenario switches.
export function openRunExample(location,store) {
  const params=new URLSearchParams(location.search);
  if (!location.pathname.replace(/\/$/,'').endsWith('/run-management/order-management') ||
      params.get('run')!=='48213' || params.has('tour') || params.has('mode')) return;
  const sheet=params.get('sheet'),view=params.get('view'),state=store.getState();
  if (view==='list' && sheet==='48214' && state.world.runSheets[sheet]?.fleetId===state.fleetId)
    store.setState({omView:view,selectedKey:'plan-'+sheet});
  else if (view==='map') store.setState({omView:view});
}

// Use the route comparison tiles, but keep placement's draft and confirmation.
function placementTiles(placement,say) {
  const {draft,busy,routeOptions,setMode}=placement;
  const modes=['legs','replan'];
  function tile(mode,index) {
    const keep=mode==='legs',selected=draft.mode===mode;
    function choose(event) {
      if(busy)return;
      let next=index;
      if(event.type==='keydown'){
        if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(event.key))next=1-index;
        else if(event.key==='Home')next=0;
        else if(event.key==='End')next=1;
        else if(![' ','Enter'].includes(event.key))return;
        event.preventDefault();
      }
      if(next!==index)event.currentTarget.parentElement.children[next].focus();
      setMode(modes[next]);
    }
    return u.jsxs(y7,{
      role:'radio','aria-checked':selected,'aria-disabled':busy,tabIndex:selected&&!busy?0:-1,
      $selected:selected,$disabled:busy,onClick:choose,onKeyDown:choose,'data-testid':'route-tile-'+mode,
      children:[
        u.jsx('span',{className:'t-eyebrow',children:keep?say('Only selected orders','只指派已選訂單'):say('All remaining stops','所有剩餘站點')}),
        u.jsx('h4',{className:'t-name',children:keep?say('Keep existing stop order','保留原本的站點順序'):say('Replan remaining stops','重新規劃剩餘站點')}),
        keep?u.jsx(O6e,{'data-testid':'om-route-recommendation',children:say('Recommended','建議')}):
          routeOptions.replan.length>0&&routeOptions.replan.every(row=>row.sameOrder)&&
          u.jsx('span',{className:'t-foot',children:say('Same stop order','站點順序相同')}),
        u.jsx('div',{className:'om-route-impact',children:routeOptions[mode].map(row=>
          u.jsxs('div',{children:[
            u.jsxs('span',{children:[row.label,' · ',row.stops,say(row.stops===1?' stop':' stops',' 站')]}),
            u.jsxs('strong',{children:[l7(row.distance),say(' km · ',' 公里 · '),l7(row.minutes),say(' min',' 分鐘')]})
          ]},row.key))})
      ]
    },mode);
  }
  return u.jsxs('div',{className:'om-route-options',children:[
    u.jsx('span',{children:say('Estimated route changes','預估路線變化')}),
    u.jsx(j6e,{className:'rc-tiles',role:'radiogroup','aria-label':say('Stop order','站點順序'),children:modes.map(tile)})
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
  const directEntry='const i=c.get("mode");';
  once(directEntry, '('+openRunExample.toString()+')(location,kt);'+directEntry);
  // Translate rendered labels only. Route keys and permission checks stay stable.
  once('className:"om-head",eyebrow:"Run Management",title:"Order Management"', 'className:"om-head",eyebrow:orderText("Run Management","配送管理"),title:orderText("Order Management","訂單管理")');
  once('children:j.label},j.key)})})}),_&&u.jsx(YL', 'children:orderText(j.label,({"Order Management":"訂單管理","Run Sheets":"運送計劃","Order Status":"訂單狀態","Route Planning":"路線規劃"})[j.label]??j.label)},j.key)})})}),_&&u.jsx(YL');
  once('placeholder:ot,label:M7,testId:"om-search-input"', 'placeholder:orderText(ot,"訂單、司機或運送計劃"),label:orderText(M7,"訂單、司機或運送計劃"),testId:"om-search-input"');
  once('u.jsx(c7,{children:"Run Sheets"})', 'u.jsx(c7,{children:orderText("Run Sheets","運送計劃")})');
  once('children:["Unallocated Orders ",u.jsx("span",{"data-testid":"pending-count"', 'children:[orderText("Unallocated Orders ","未分配訂單 "),u.jsx("span",{"data-testid":"pending-count"');
  once('children:"Assign"}):H&&ee.has(ke.id)', 'children:orderText("Assign","指派")}):H&&ee.has(ke.id)');
  once('" Map"', 'orderText(" Map"," 地圖")');
  once('" List"', 'orderText(" List"," 列表")');
  once('"Switch between list and map view"', 'orderText("Switch between list and map view","切換列表或地圖")');
  once('"Pick every Order on this Run Sheet"', 'orderText("Pick every Order on this Run Sheet","選取此運送計劃的所有訂單")');
  once('label:"Orders & Run Sheets"', 'label:orderText("Orders & Run Sheets","訂單及運送計劃")');
  once('label:"View Status"', 'label:orderText("View Status","檢視狀態")');
  once('children:"Select Orders"', 'children:orderText("Select Orders","選取訂單")');
  once('key:"changes",label:"Changes"', 'key:"changes",label:orderText("Changes","變更")');
  once('"runsheet-filter",options:[{value:"all",label:"All"', '"runsheet-filter",options:[{value:"all",label:orderText("All","全部")');
  once('value:"onDuty",label:"On Duty"', 'value:"onDuty",label:orderText("On Duty","當班")');
  once('value:"idle",label:"Free"', 'value:"idle",label:orderText("Free","空閒")');
  once('"data-testid":"om-map-reorder",children:lL', '"data-testid":"om-map-reorder",children:orderText(lL,"調整站點順序")');
  once('"data-testid":"om-reorder-stops",children:lL', '"data-testid":"om-reorder-stops",children:orderText(lL,"調整站點順序")');
  once('status:e,tone:G8e(t,n),size:r', 'status:orderText(e,({"In Transit":"配送中","To Be Scheduled":"待排程","Scheduled":"已排程","Completed":"已完成","Cancelled":"已取消"})[e]??e),tone:G8e(t,n),size:r');
  once('children:"Changes"}),u.jsx(Ii', 'children:orderText("Changes","變更")}),u.jsx(Ii');
  once('`Stop ${n} of ${R.length} · ${t.driver.name}`', 'orderText(`Stop ${n} of ${R.length} · ${t.driver.name}`,`第 ${n} 站，共 ${R.length} 站 · ${t.driver.name}`)');
  once('u.jsx("h3",{"aria-live":"polite",children:a}),u.jsxs("p",{className:"om-placement-context"',
       'u.jsx("h3",{"aria-live":"polite",children:t.gap&&e.active?.runSheet&&!t.from&&!e.busy?say("Assign selected orders","指派已選訂單"):a}),u.jsxs("p",{className:"om-placement-context"');
  // Keep route colours beside driver names, never as a leading stripe.
  once('grid-template-columns: auto 1fr auto;\n  gap: 12px;\n  align-items: center;\n  padding: 12px 12px 12px 16px;',
       'grid-template-columns: minmax(0,1fr) auto;\n  gap: 12px;\n  align-items: center;\n  padding: 12px 12px 12px 16px;');
  once('u.jsx(d6,{$color:ke.color}),u.jsxs("div",{className:"rh-main"', 'u.jsxs("div",{className:"rh-main"');
  once('className:"t",children:ke.driver.name}),', 'className:"t",children:ke.driver.name}),u.jsx(d6,{$color:ke.color,"aria-hidden":!0}),');
  once('u.jsx(d6,{$color:a.color,"aria-hidden":!0}),u.jsx("span",{className:"name",children:ls(a.driver.name)})',
       'u.jsx("span",{className:"name",children:ls(a.driver.name)}),u.jsx(d6,{$color:a.color,"aria-hidden":!0})');
  once('u.jsx(d6,{$color:fe.color}),u.jsx("span",{className:"nm",children:fe.name})',
       'u.jsx("span",{className:"nm",children:fe.name}),u.jsx(d6,{$color:fe.color,"aria-hidden":!0})');
  once('function $8e(e,t,n)', [needsScanReview,scanChoice,activeHandover,assignmentReceipt,auReceivingRun,placementTiles].map(String).join(';')+';function $8e(e,t,n)');
  // Annotate only the receipt returned by the native confirmation path.
  once('function OT(e,t){var a;', 'function OT(e,t){var a;const detail=()=>assignmentReceipt(e,t,/^zh/i.test(new URLSearchParams(location.search).get("lang")||document.documentElement.lang),!!fx(tr.getWorld(),e.toKey)?.planStartTime);');
  once('sentence:`${r} added to ${o[0]}.`','sentence:`${r} added to ${o[0]}.`+detail()');
  once('sentence:`${r} moved from ${o[0]} to ${o[1]}.`','sentence:`${r} moved from ${o[0]} to ${o[1]}.`+detail()');
  once('function FS(e,t,n,r,o=!1){const a=e.orders[t];','function FS(e,t,n,r,o=!1){if(heldReason(t))return heldReason(t);const a=e.orders[t];');
  once('return{draft:r,unavailable:k,removeUnavailable(q){','return{draft:r,chooseScan(move,again=false){if(!r||p.current||!r.from||!(r.scanned||r.ids.includes("S0170025")))return;const next=scanChoice(r,move,again);if(!move)n?.("S0170025");l("");next?o(next):y()},unavailable:k,removeUnavailable(q){');
  once('!r||!T||!X||p.current)return;const q=Y=>a7(Y,r,t)','!r||!T||!X||p.current||needsScanReview(r))return;const q=Y=>a7(Y,r,t)');
  once('o({...r,to:q,targetRevision:', 'o({...r,to:q,scanOverride:false,targetRevision:');
  once('o({...r,to:q,gap:G?r.gap:void 0,sourceRevision:', 'o({...r,to:q,scanOverride:false,gap:G?r.gap:void 0,sourceRevision:');
  once('function R8e({p:e}){var l,c,i,p,v;', 'function R8e({p:e}){var l,c,i,p,v;const language=N_(state=>state.profile.language),zh=(new URLSearchParams(cd().search).get("lang")??language)==="zh-TW",say=(en,tw)=>zh?tw:en;');
  once('className:"om-placement-dock","aria-label":"Order placement"', 'className:"om-placement-dock",style:{maxHeight:"min(74%, 72dvh)",overflowY:"auto",overscrollBehavior:"contain"},"aria-label":say("Order placement","安排配送")');
  once('t.ids.length} orders`," · ",t.from?"From Run Sheet "+Rr(t.from):"Unallocated Orders"',
       't.ids.length}${say(" orders"," 筆訂單")}`," · ",t.from?say("From Run Sheet ","原運送計劃 ")+Rr(t.from):say("Unallocated Orders","未分配訂單")');
  once('!e.active&&e.targets.some(y=>y.runSheet)&&u.jsxs("p",{children:["Select a driver’s route label to place ",t.ids.length===1?"this order":"these orders","."]})','auReceivingRun(u,e,t,say,ls,Sl)');
  once('!t.gap&&u.jsxs("p",{children:["Select a ",u.jsx("strong",{children:"+"})," on the route between the stops you want."]})','t.from&&!t.gap&&u.jsxs("label",{className:"om-placement-field",children:[say("Stop position","插入站點的位置"),u.jsxs("select",{"data-testid":"om-stop-position",value:"",onChange:y=>e.chooseGap(e.gaps[Number(y.target.value)]),disabled:e.busy,children:[u.jsx("option",{value:"",disabled:true,children:e.modal?say("Choose a position","選擇位置"):say("Choose a position or select + on the route","選擇位置，或點選路線上的 ＋")}),e.gaps.map((y,i)=>u.jsx("option",{value:String(i),children:say(eM(y,e.stops),s7(e.stops.find(w=>w.id===y.afterStopId))+" 之後、"+s7(e.stops.find(w=>w.id===y.beforeStopId))+" 之前")},i))]})]})');
  once('disabled:!e.ready||e.busy,onClick:()=>void e.apply(),"data-testid":"om-placement-apply"','disabled:!e.ready||e.busy||needsScanReview(t),onClick:()=>void e.apply(),"data-testid":"om-placement-apply"');
  once('e.busy?"Applying…":(v=t.to)!=null&&v.startsWith("idle-")?"Create run sheet":"Apply changes"', 'e.busy?say("Assigning…","指派中…"):(v=t.to)!=null&&v.startsWith("idle-")?say("Create run sheet","建立運送計劃"):say("Assign","指派")');
  once('t.gap&&u.jsx("p",{className:"om-placement-position"', 't.gap&&(r||t.from)&&u.jsx("p",{className:"om-placement-position"');
  // Calculate each affected run once. Both cards use the native estimates.
  // Map preview, staging and final apply still receive the selected mode only.
  for (const component of ['j6e=$e.div','y7=$e.div','O6e=$e.span','u.jsxs(y7,','u.jsx(O6e,']) check(source.includes(component));
  once('A=X&&r&&T?[...r.from?', 'placementRoutes=X&&r&&T?[...r.from?');
  once('Y=r.mode==="legs"?G.legsOnly:G.replan,U=am(G.before.map(Q=>Q.coordinate)),Z=am(Y.map(Q=>Q.coordinate));',
       'U=am(G.before.map(Q=>Q.coordinate));return mode=>{const Y=mode==="legs"?G.legsOnly:G.replan,Z=am(Y.map(Q=>Q.coordinate));');
  once('stops:Y.filter(Q=>Q.kind!=="warehouse").length}}):[],z=async()=>',
       'sameOrder:G.sameAsLegsOnly,stops:Y.filter(Q=>Q.kind!=="warehouse").length}}}):[],routeOptions={legs:placementRoutes.map(fn=>fn("legs")),replan:placementRoutes.map(fn=>fn("replan"))},A=r?.mode==="legs"?routeOptions.legs:routeOptions.replan,z=async()=>');
  once('busy:c,previews:A,apply:z,','busy:c,routeOptions,previews:A,apply:z,');
  const radioStart=source.indexOf('(!r||t.from||t.ids.length>1)&&u.jsxs("fieldset",{className:"om-placement-policy"');
  const radioEnd=source.indexOf('e.previews.length>0&&u.jsx("ul",{className:"om-placement-estimates"',radioStart);
  check(radioStart>0&&radioEnd>radioStart&&source.slice(radioStart,radioEnd).split('name:"route-policy"').length===3);
  once(source.slice(radioStart,radioEnd),'(!r||t.from||t.ids.length>1)?placementTiles(e,say):');
  once('e.protection.reason," Choose a position after this stop."',
    'say(e.protection.stopId==="48213-s2"?"Stop 1 done · Stop 2 locked":"Next stop locked",e.protection.stopId==="48213-s2"?"第 1 站已完成 · 第 2 站已鎖定":"下一站已鎖定"),say(" · ETA "," · 預計抵達 "),e.protection.eta');
  once('children:["Run Sheet ",e.active.runSheet.id]', 'children:[say("Run Sheet ","運送計劃 "),e.active.runSheet.id]');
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
    'Selected position':'已選位置','Estimated route changes':'預估路線變化','Refresh preview':'更新預覽'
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
