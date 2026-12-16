// The on-road guide opens the earlier point on the same native run. Other
// guides retain the later exception evidence and their existing saved work.
function carrierRunStart(){
  const url=new URLSearchParams(location.search);
  const guide=url.get('tour'), direct=url.get('run')==='48213';
  const key='sg-public-au-v1:active-48213';
  const start=direct||guide==='on-road';
  try {
    if(start)sessionStorage.setItem(key,'1');
    else if(guide)sessionStorage.removeItem(key);
    return start||sessionStorage.getItem(key)==='1';
  } catch {return start}
}

function carrierStopLabel(stop,label){
  if(stop.kind!=='pickup'||!stop.id.startsWith('48213-collect-'))return label;
  const lang=new URLSearchParams(location.search).get('lang')||document.documentElement.lang;
  return (/^zh/i.test(lang)?'取貨':'Pickup')+' · '+label;
}

// Both the route preview and the native confirmation use this insertion.
// A pickup records a plan, never a scan, a driver's acknowledgement or POD.
export function includeCollection(stops,orders,gap,protectedId){
  const handover=protectedId==='48213-s3'&&orders.some(order=>order.id==='S0170025');
  if(!orders.length||(!handover&&protectedId!=='48213-s2'))return stops;
  const depot=stops[0],pos=stops.findIndex(s=>s.id===gap.afterStopId)+1;
  if(!pos||depot.kind!=='warehouse')return stops;
  const ids=orders.map(order=>order.id);
  const first=stops.findIndex(s=>s.kind==='delivery'&&s.orderIds.some(id=>ids.includes(id)));
  if(first<pos)throw Error('Choose a collection point before delivery.');
  const result=stops.slice();
  result.splice(pos,0,{id:'48213-collect-'+ids.join('-'),kind:'pickup',
    address:depot.address,coordinate:depot.coordinate,recipientName:'Oakfield Depot',
    plannedArrival:'',orderIds:ids});
  return result;
}

// Snapshot only inputs that affect placement. App sync and a receipt
// changing independently are not route edits.
export function reviewStamp(world,draft){
  const orders=draft.ids.map(id=>{
    const o=world.orders[id];
    return o&&[id,o.statusId,o.runSheetId,o.address,o.coordinate,o.items,o.stock,o.isGhost,!!o.pod];
  });
  const runs=[draft.from,draft.to].map(key=>{
    if(!key)return null;
    const run=world.runSheets[key.slice(5)];
    const uid=run?.driverUid??key.slice(5);
    const driver=world.drivers.find(d=>d.uid===uid);
    return [uid,driver?.active,run?.revision,run?.stops.map(s=>[s.id,s.orderIds,s.coordinate,s.actualArrival])];
  });
  return JSON.stringify([orders,runs]);
}

export function staleReview(world,draft,zh){
  if(!draft.review||draft.review===reviewStamp(world,draft))return '';
  return zh?'訂單、司機或路線已變更。請更新預覽，重新核對後再指派。':
    'The order, driver or route changed. Refresh the preview and check the changes before assigning.';
}

export function reconcileDrafts(entries,world,sending=false){
  // Never use the position of a card, an acknowledgement or a timeout as
  // proof of success. Reconcile the saved order against the receiving run.
  return entries.map(entry=>{
    // An unsent draft has no submission receipt, even when another
    // dispatcher chose exactly the same destination.
    if(entry.status==='draft')return entry;
    // Reload during calculation has no native receipt. Restore unchecked so
    // even an identical assignment from another tab still needs review.
    if(entry.status==='sending')return sending?entry:{...entry,status:'draft',checked:false};
    const {ids,to}=entry.draft;
    const run=world.runSheets[to.slice(5)];
    const arrived=ids.filter(id=>world.orders[id]?.runSheetId===run?.id&&
      run?.stops.some(s=>s.kind==='delivery'&&s.orderIds.includes(id)));
    if(ids.length&&run&&arrived.length===ids.length)return {...entry,status:'confirmed',checked:false};
    if(arrived.length||entry.status==='confirmed')return {...entry,status:'check'};
    return entry;
  });
}

// Commit the pending marker before sending. Stop on a conflict or unknown
// outcome. A receipt must be backed by the destination delivery on reload.
export async function submitDrafts(list,{validate,send,readWorld,write,warn,offline='Connection lost. Check assignment status before retrying.'}){
  warn('');
  for(const row of list){
    if(row.status!=='draft'||!row.checked)continue;
    const reason=validate(row.draft);
    if(reason){warn(reason);break}
    row.status='sending';
    if(!write(list))return;
    let response;
    try{response=await send(row.draft)}
    catch{row.status='check';write(list);warn(offline);return}
    if(response.status==='failed'){
      row.status='draft';warn(response.sentence);write(list);return;
    }
    row.status='check';
    if(response.status==='unknown'){write(list);warn(response.sentence);return}
    if(reconcileDrafts([row],readWorld())[0].status!=='confirmed'){write(list);return}
    row.status='confirmed';row.checked=false;
    if(!write(list))return;
  }
}

// Direct assignment can leave an order selected in Unallocated Orders.
// Only a positive acknowledgement releases this submission's own selection.
export function clearAssigned(status,ids,remove){
  if(status==='confirmed')ids.forEach(id=>remove?.(id));
}

export function trackResume(rows,draft,status){
  return rows.map(row=>row.status!=='confirmed'&&row.draft.ids.join(',')===draft.resumeKey?
    {...row,draft,status}:row);
}

function useRunDrafts(world,fleet,open,clear,reset,selection){
  const key=z8+':review:'+fleet, [serial,change]=m.useState(0);
  const [warning,warn]=m.useState(''), lock=m.useRef(false);
  const [busy,setBusy]=m.useState(false);
  const read=()=>{
    try{
      const list=JSON.parse(sessionStorage.getItem(key)||'[]');
      return reconcileDrafts(list,world,lock.current||list.some(row=>row.status==='sending')&&kt.getState().assigning);
    }catch{return []}
  };
  const write=list=>{
    try{sessionStorage.setItem(key,JSON.stringify(list));change(serial+1);return true}
    catch{warn(say('Draft storage unavailable. Keep this review open.','無法儲存草稿，請先保留此畫面。'));return false}
  };
  const entries=read();
  function resume(row){
    // Keep the stored draft until the native confirmation is read back.
    // Cancel, reload and navigation must not destroy the remaining work.
    clear('');warn('');open({...row.draft,resumeKey:row.draft.ids.join(',')});
  }
  const zh=/^zh/i.test(new URLSearchParams(location.search).get('lang')||document.documentElement.lang);
  const say=(a,b)=>zh?b:a;
  function showIssue(message){
    if(zh&&message==='No suitable schedule was found for this assignment.')warn('找不到適用於這次指派的班次。');
    else if(zh&&message==='The connection dropped before the result came back. Check the latest status before trying again.')warn('收到結果前連線中斷。請先核對最新指派狀態，再決定是否重試。');
    else warn(message);
  }
  function stage(draft,active,previews){
    const list=read().filter(row=>!draft.resumeKey||row.status!=='draft'||row.draft.ids.join(',')!==draft.resumeKey);
    if(!active?.runSheet||!draft.gap||needsScanReview(draft)||a7(tr.getWorld(),draft,fleet))return;
    const conflict=hasConflict(list,draft);
    if(conflict){warn(say('Review the draft for this order or run first.','請先檢查這筆訂單或這趟車的草稿。'));return}
    const entry={draft:{...draft,review:reviewStamp(tr.getWorld(),draft)},label:ls(active.driver.name)+' · '+active.runSheet.id,
      impact:previews.map(p=>p.label+' '+l7(p.distance)+say(' km / ',' 公里 / ')+l7(p.minutes)+say(' min',' 分鐘')).join(' · '),
      status:'draft',checked:true};
    if(write([...list,entry])){warn('');draft.ids.forEach(id=>selection?.(id));reset()}
  }
  async function submit(){
    if(lock.current||kt.getState().assigning||kt.getState().reconcileRequired)return;
    lock.current=true;setBusy(true);warn('');
    try{
      await submitDrafts(read(),{
        validate:d=>a7(tr.getWorld(),d,fleet)||(needsScanReview(d)&&say('Review the scan.','請核對掃描紀錄。')),
        send:d=>kt.getState().confirmLinkedChanges([c3(d,d.to)],w=>a7(w,d,fleet)),
        readWorld:()=>tr.getWorld(),write,warn:showIssue,
        offline:say('Connection lost. Check assignment status before retrying.','連線中斷，請先核對指派狀態再重試。')
      });
    }finally{lock.current=false;setBusy(false)}
  }
  const button=(id,title,fn,disabled=false)=>u.jsx('button',{type:'button','data-testid':id,
    className:'om-placement-link',disabled:busy||disabled,onClick:fn,children:title});
  const count=entries.filter(row=>row.status==='draft'&&row.checked).length;
  const review=entries.length?u.jsxs('section',{'data-testid':'om-staged',
    className:'om-placement-dock',style:{maxHeight:'50%',overflowY:'auto',padding:12},children:[
    u.jsx('strong',{children:say('Review changes','核對變更')}),
    entries.map((row,i)=>{
      const d=row.draft,confirmed=row.status==='confirmed',pending=row.status==='draft';
      const run=world.runSheets[d.to.slice(5)];
      const changed=pending&&a7(world,d,fleet);
      const status=confirmed?say('Assigned','已指派'):pending?say('Draft','草稿'):say('Check assignment status','請核對指派狀態');
      const pick=run?.id===48213&&carrierActive;
      const ack=run?.appAck==='synced'?say('App synced','應用程式已同步'):say('Sync pending','等待同步');
      return u.jsxs('div',{style:{paddingBlock:6},children:[
        u.jsxs('label',{children:[pending&&u.jsx('input',{type:'checkbox',checked:row.checked,disabled:busy,
          onChange:()=>write(entries.map((v,j)=>i===j?{...v,checked:!v.checked}:v))}),
          ' '+row.label+' · '+d.ids.join(', ')+' · '+status]}),
        u.jsx('p',{children:changed||row.impact}),
        d.scanOverride&&typeof d.scanAgain==='boolean'&&u.jsx('p',{'data-testid':'om-handover-policy',
          children:(d.scanAgain?say('Scan again','重新掃描'):say('No new scan required','不需重新掃描'))+say(' · Handover pending',' · 待交接')}),
        pick&&u.jsx('p',{children:(confirmed?ack+' · ':'')+say('Oakfield Depot · Driver acknowledgement and pickup unconfirmed.','Oakfield 倉庫 · 司機回覆與取貨均待確認。')}),
        pending&&button('om-resume-'+i,say('Review remaining draft','檢查剩餘草稿'),()=>resume(row)),
        row.status!=='check'&&button('om-discard-'+i,confirmed?say('Dismiss receipt','關閉結果'):say('Discard draft','捨棄草稿'),()=>{if(write(entries.filter((_,j)=>i!==j)))warn('')})
      ]},row.label+i)
    }),
    warning&&u.jsx('p',{role:'alert',children:warning}),
    count>0&&button('om-assign-selected',say('Assign selected','指派已選項目')+' ('+count+')',submit)
  ]}):null;
  function track(d,status){
    if(!d.resumeKey)return true;
    const rows=read();
    if(status==='sending'&&!rows.some(row=>row.status==='draft'&&row.draft.ids.join(',')===d.resumeKey))return false;
    return write(trackResume(rows,d,status));
  }
  function hasConflict(list,draft){
    return list.some(row=>row.status!=='confirmed'&&
      (row.draft.ids.some(id=>draft.ids.includes(id))||
      [draft.from,draft.to].filter(Boolean).some(k=>[row.draft.from,row.draft.to].includes(k))));
  }
  function conflict(change){
    return hasConflict(read(),{ids:change.orderIds,from:change.fromKey,to:change.toKey});
  }
  function recordSplit(moves,after,policies,keep){
    const receipts=[];
    for(const {orderId,to} of moves){
      const target=after.runSheets[after.orders[orderId]?.runSheetId];
      const choice=policies.find(item=>item.orderId===orderId&&item.to===to);
      if(!target||(!choice&&!target.planStartTime))continue;
      const driver=after.drivers.find(d=>d.uid===to);
      const draft={ids:[orderId],to:'plan-'+target.id,scanOverride:!!choice,scanAgain:choice?.again};
      const route=keep?say('Stop order kept','保留站點順序'):say('Remaining stops replanned','已重新規劃剩餘站點');
      receipts.push({draft,label:ls(driver.name)+' · '+target.id,status:'confirmed',checked:false,
        impact:choice?route:route+say(' · Handover pending',' · 待交接')});
    }
    if(receipts.length)write([...read(),...receipts]);
  }
  return {review,stage,warning,busy,track,conflict,recordSplit,clearWarning:()=>warn('')};
}

// The demo persists one operations snapshot per scenario across tabs. A
// regional settings restore or a delayed sync must never republish an old
// copy. Keep session drafts local, serialise only the final assignment and
// merge a newer snapshot before applying an unrelated driver's change.
function operationStore(){
  let ready=false,saved=null,last=null;
  const message=()=> /^zh/i.test(new URLSearchParams(location.search).get('lang')||document.documentElement.lang)
    ?'其他分頁已變更訂單或路線。請重新載入並核對變更。'
    :'Orders or routes changed in another tab. Reload and review the changes.';
  function restored(text){
    saved=text;last=zG(tr.getWorld());ready=true;
  }
  function write(world){
    if(!ready)return;
    const next=zG(world);
    if(last===next)return;
    if(localStorage.getItem(z8)!==saved){
      kt.setState({storageWarning:message()});
      return;
    }
    localStorage.setItem(z8,next);
    last=saved=next;
  }
  function refresh(group){
    const current=localStorage.getItem(z8);
    if(saved===current)return true;
    if(!current||!group)return false;
    const prior=tr.getWorld(),before=JSON.parse(last);
    // Acknowledgement alone cannot invalidate a route. Recheck the full
    // order payload, both runs of a transfer and newly allocated run IDs.
    const route=run=>run&&{...run,appAck:undefined};
    const stale=group.rows.some(row=>{
      const id=Rr(row.key);
      return id==null||!prior.runSheets[id];
    });
    if(stale)return false;
    const fresh={};
    if(!S_e({world:()=>prior,mutate:fn=>fn(fresh)},current))return false;
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    for(const row of group.rows){
      const id=Rr(row.key),run=before.runSheets[id];
      if(!run||!same(route(run),route(fresh.runSheets[id])))return false;
      const ids=[...row.addOrders,...row.cancelOrders,...row.rescheduleOrders,
        ...row.reassignIn.map(item=>item.orderId),...run.stops.flatMap(stop=>stop.orderIds)];
      if(ids.some(k=>!same(before.orders[k],fresh.orders[k])))return false;
    }
    // Preserve unsaved local work if a prior write was rejected.
    if(!same(prior.orders,before.orders)||!same(prior.receipts,before.receipts)||
       Object.keys(prior.runSheets).some(id=>!same(route(prior.runSheets[id]),route(before.runSheets[id]))))return false;
    ready=false;
    try{tr.kernel.mutate(world=>Object.assign(world,fresh));restored(current)}
    finally{ready=true}
    return true;
  }
  async function commit(group,apply){
    const check=()=>{
      try{if(!refresh(group))return lr(140,message())}
      catch{return lr(140,message())}
      const result=apply();
      // A dropped response suppresses the native event. Keep the commit
      // visible to the next tab before releasing the write lock.
      if(result.unknown)try{write(tr.getWorld())}catch{}
      return result;
    };
    const unavailable=()=>lr(140,/^zh/i.test(new URLSearchParams(location.search).get('lang')||document.documentElement.lang)
      ?'未指派。請使用支援 Web Locks 的瀏覽器，在安全連線下重新載入並核對變更。'
      :'Not assigned. Use a secure connection and a browser with Web Locks, then reload and review your changes.');
    let started=false;
    try{
      const locks=globalThis.navigator?.locks;
      if(!locks?.request)return unavailable();
      return await locks.request(z8,()=>{started=true;return check()});
    }catch(error){
      if(started)throw error;
      return unavailable();
    }
  }
  return {restored,write,commit};
}

export function patchRun(source){
  if(source.includes('function carrierRunStart('))return source;
  const once=(before,after)=>{
    if(source.split(before).length!==2)throw Error('Carrier active run source drift: '+before.slice(0,50));
    source=source.replace(before,()=>after);
  };
  once('u.jsx(UTe,{ref:j,mapboxAccessToken:hX,mapStyle:V,',
       'u.jsx(UTe,{ref:j,mapboxAccessToken:hX,useWebGL2:true,mapStyle:V,');
  // The transport restarts its result counter on reload. Scope inserted
  // stop IDs by run and order so the second assignment cannot reuse a pin.
  once('H=>`${n.resultId}-n${j.indexOf(H)+1}`',
       'H=>`${n.key}-${H}-${n.resultId}-n${j.indexOf(H)+1}`');
  once('IR(y,t.orders[H],`${n.resultId}-n${ee+1}`',
       'IR(y,t.orders[H],`${n.key}-${H}-${n.resultId}-n${ee+1}`');
  // Preserve a real sample history entry across refusal and override.
  once('const y=p[48213];y.planStartTime=',
    'const scannedOrder=i.S0170025;scannedOrder.history.push({at:On+"T07:55:00+11:00",statusId:scannedOrder.statusId,runSheetId:48214,actor:"Oakfield Depot",note:"Warehouse scan · S0170025",event:"warehouse-scan"});const y=p[48213];y.planStartTime=');
  const seed='const z8="sg-public-au-v1:operations:v1"';
  once('children:ne.kind==="warehouse"?"Warehouse":ne.address}', 'children:ne.kind==="warehouse"?"Warehouse":carrierStopLabel(ne,ne.address)}');
  once('"data-testid":"om-stop-title",children:oe}', '"data-testid":"om-stop-title",children:carrierStopLabel(e,oe)}');
  once(seed,[carrierRunStart,carrierStopLabel,includeCollection,reviewStamp,staleReview,reconcileDrafts,submitDrafts,clearAssigned,trackResume,useRunDrafts,operationStore].map(String).join(';')+
    ';const carrierActive=carrierRunStart();'+seed+'+(carrierActive?":approach-2":"")');
  once('function zG(e){return JSON.stringify','const carrierOperations=operationStore();function zG(e){return JSON.stringify');
  once('localStorage.setItem(z8,zG(e)),localStorage.setItem(eK,','carrierOperations.write(e),localStorage.setItem(eK,');
  once('localStorage.setItem(z8,zG(tr.getWorld()))','carrierOperations.write(tr.getWorld())');
  once('kt.subscribe((p,v)=>{if(p.unconfirmed','carrierOperations.restored(o);kt.subscribe((p,v)=>{if(p.unconfirmed');
  once('const a=this.worldState.groups.find(v=>v.groupId===t);',
       'return carrierOperations.commit(r,()=>{const a=this.worldState.groups.find(v=>v.groupId===t);');
  once('reason:"disconnected"}}:Gi}async previewReorder(t,n){',
       'reason:"disconnected"}}:Gi})}async previewReorder(t,n){');
  once('let k=Math.floor(_.length*.42);','let k=Math.floor(_.length*(carrierActive ? .19 : .42));');
  once('[1,2].forEach(q=>{const G=y.stops[q]', '(carrierActive?[1]:[1,2]).forEach(q=>{const G=y.stops[q]');
  once('y.stops.slice(3,-1)','y.stops.slice(carrierActive?2:3,-1)');
  once('G=Gv(v++,"sevenhills",1,12,{runSheetId:48213});G.items=',
    'G=Gv(v++,"sevenhills",1,carrierActive?8:12,{runSheetId:48213});if(carrierActive){q.liveEta="10:45";G.history.push({at:On+"T08:02:00+11:00",statusId:8,runSheetId:48213,actor:"Driver N 03 Liam Wilson"});i[G.id]=G;q.orderIds.push(G.id)}else{G.items=');
  once('y.hasException=!0;const Y=i[y.stops[1]', 'y.hasException=!0}const Y=i[y.stops[1]');
  once('plannedArrival:""})}return l}var NG=', 'plannedArrival:""})}return includeCollection(l,t,n,o)}var NG=');
  once('function a7(e,t,n){var c;', 'function a7(e,t,n){var c;const changed=staleReview(e,t,/^zh/i.test(new URLSearchParams(location.search).get("lang")||document.documentElement.lang));if(changed)return changed;');
  once('o({...r,to:q,scanOverride:false,targetRevision:', 'o({...r,to:q,review:reviewStamp(e,{...r,to:q}),scanOverride:false,scanAgain:undefined,targetRevision:');
  once('o({...r,to:q,scanOverride:false,gap:G?', 'o({...r,to:q,review:reviewStamp(e,{...r,to:q}),scanOverride:false,scanAgain:undefined,gap:G?');
  once('o({...r,ids:G}):y()', 'o({...r,ids:G,review:undefined}):y()');
  once('Y.status!=="failed"?o(null):(l(Y.sentence)', 'Y.status!=="failed"?(clearAssigned(Y.status,r.ids,n),reviewQueue.clearWarning(),o(null)):(l(Y.sentence)');
  // Hook the existing OM placement controls, leaving the map failure guard intact.
  once('v=m.useRef();function y(){p.current||','v=m.useRef(),reviewQueue=useRunDrafts(e,t,o,l,y,n);function y(){p.current||');
  once('return{draft:r,chooseScan(', 'return{queue:reviewQueue,draft:r,chooseScan(');
  // Placement is shared with List. A missing map must never hide a
  // confirmation or prevent recovery. The map keeps its own error state.
  once('we&&u.jsx(R8e,{p:ge}),u.jsx(cMe,','u.jsx(cMe,');
  // Staging restores the original view. Keep one copy of the same draft
  // and placement controls in the visible column, including after reload.
  const dock='we?u.jsx(R8e,{p:ge}):C==="direct"&&ge.queue.review';
  const map='Pje,{"data-testid":"om-map-col","data-scene-view":Ho.effective,"data-map-pitch":ft,style:Gr?{"--map-bottom-inset":"96px"}:void 0,children:[';
  once(map,map+dock+',');
  const list='vm,{style:{overflow:"hidden"},"data-testid":"om-detail-panel",children:';
  once('u.jsx('+list,'u.jsxs('+list+'[');
  const end='})}):u.jsxs('+map;
  once(end,'}),'+dock+']}):u.jsxs('+map);
  once('p.current=!0,i(!0);try{const Y=await kt.getState().confirmLinkedChanges([c3(r,T.key)],q);',
       'if(!reviewQueue.track(r,"sending"))return;p.current=!0,i(!0);try{const Y=await kt.getState().confirmLinkedChanges([c3(r,T.key)],q);reviewQueue.track(r,Y.status==="failed"?"draft":"check");');
  once('next?o(next):y()},unavailable:k', 'next?o({...next,review:move?r.review:reviewStamp(e,next)}):y()},unavailable:k');
  once('className:"om-placement-footer",children:u.jsx("button",',
    'className:"om-placement-footer",children:[e.queue.warning&&u.jsx("span",{role:"alert",children:e.queue.warning}),e.active?.runSheet&&u.jsx("button",{type:"button",className:"om-placement-link","data-testid":"om-stage",disabled:!e.ready||e.busy||needsScanReview(t),onClick:()=>e.queue.stage(t,e.active,e.previews),children:say("Add to draft","加入草稿")}),u.jsx("button",');
  once('say("Assign","指派")})})]})}', 'say("Assign","指派")})]})]})}');
  once('say("Assign","指派")})]})]})}', '(carrierActive?say("Assign now","立即指派"):say("Assign","指派"))})]})]})}');
  return source;
}
