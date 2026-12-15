function orderText(en,tw){
  const lang=new URLSearchParams(location.search).get('lang')||document.documentElement.lang;
  return lang.startsWith('zh')?tw:en;
}

// A successful in-memory mutation can still have failed to reach browser storage.
export function orderNotice(notify,path,warning,message,options){
  if(warning&&path.includes('/run-management/order-status'))return notify('warning',warning);
  return notify('done',message,options);
}

// Re-read both the order and the grant when a confirmation finally runs.
export function canCloseOrder(world,id,fleet,can,action,protection){
  const order=world.orders[id];
  return !!order && order.fleetId===fleet && !order.pod && !order.isGhost &&
    !order.rescheduled && ![9,10,11,12,13,14,15,16].includes(order.statusId) &&
    !blocksDispatch(world,order,protection) &&
    (action==='finish'?can('ord_comp_man'):action==='cancel'&&can('ord_canc'));
}

// The same synthetic hold applies in the editor, row actions and dispatch.
export function heldReason(id,zh){
  if(id!=='S0170029')return '';
  const en='On hold. Keep this order with its current driver.',tw='這筆訂單暫停處理，請保留原指派。';
  return zh==null?orderText(en,tw):zh?tw:en;
}

export function blocksDispatch(world,order,protection){
  if(!order || order.id==='S0170029')return true;
  const run=world.runSheets[order.runSheetId];
  const next=run&&protection(run);
  return Boolean(next&&run.stops.some(stop=>stop.id===next.stopId&&stop.orderIds.includes(order.id)));
}

// Carrier demo only. Both the inline editor and the native save operation call
// the same decision. An active run does not reopen the driver's cargo for edits.
export function activeOrderEdit(world,order,actor,pending,protection){
  const visible=order.fleetId===actor.fleetId && ['admin','dispatcher'].includes(actor.role);
  const deny=reason=>({visible,reason,addressReason:''});
  if(!visible)return deny('You cannot edit delivery details for this order in this fleet.');
  const run=world.runSheets[order.runSheetId];
  if(!run || run.fleetId!==actor.fleetId || run.isDeleted || !run.planStartTime || run.planEndTime)
    return deny('This run is no longer active. Check the latest run sheet.');
  if(order.pod || order.isGhost || order.rescheduled || ![1,2,3,8].includes(order.statusId))
    return deny('This order is no longer available for editing.');
  const key='plan-'+run.id;
  if(world.locks?.runSheets?.[key])return deny('This run sheet is being edited. Check it again later.');
  if(pending(world,order.id) || world.groups.some(g=>g.rows.some(r=>r.key===key && r.status!=='assigned')))
    return deny('Finish or discard the pending Run Sheet change before editing this order.');
  const stops=run.stops.filter(s=>s.kind==='delivery' && s.orderIds.includes(order.id));
  if(stops.length!==1 || stops[0].actualArrival)return deny('Check the latest stop. It has changed or the driver has arrived.');
  const locked=protection(run);
  if(locked && locked.stopId===stops[0].id)
    return deny(locked.reason || 'The next stop is protected. Check with the driver.');
  return {visible,reason:'',addressReason:stops[0].orderIds.length===1?'':'This stop serves multiple orders. Changing its address needs a separate stop.'};
}

// The existing editor recalculates from the depot. For a departed driver,
// leave the completed and unchanged prefix intact. Recalculate estimates
// only for the remaining affected legs. Never manufacture a driver ETA.
export function refreshActiveRoute(run,edited,route,minutes,time,dwell){
  const stops=run.stops;
  const first=stops.findIndex(s=>s.id===edited.id);
  let planned=minutes(stops[0].plannedArrival),live=planned;
  for(let i=1;i<stops.length;i++){
    const stop=stops[i],prev=stops[i-1];
    if(i<first || stop.actualArrival){
      planned=minutes(stop.plannedArrival);
      live=minutes(stop.actualArrival || stop.liveEta || stop.driverEta || stop.plannedArrival);
      continue;
    }
    const leg=route.legMinutes[i-1]+(prev.kind==='warehouse'?0:dwell);
    planned+=leg;
    live+=leg;
    stop.plannedArrival=time(planned);
    stop.liveEta=time(live);
    delete stop.driverEta;
  }
  run.geometry=route.geometry;
  run.distanceKm=route.distanceKm;
  run.transitMinutes=planned-minutes(stops[0].plannedArrival);
  if(run.transitMinutes<0)run.transitMinutes+=1440;
}

// The order editor receives a narrower facade, not the owning demo store.
export function attachActiveAck(source) {
  const getter='get kernel(){return{world:()=>this.worldState,mutate:t=>this.mutate(t),';
  if(source.split(getter).length!==2)throw Error('Carrier active edit: kernel source drift');
  return source.replace(getter,()=>getter+'scheduleAppAck:ids=>this.scheduleAppAck(ids),');
}
export function patchActiveEdit(source){
  const requireOnce=part=>{
    if(source.split(part).length!==2)throw Error('Carrier active edit: source drift at '+part.slice(0,48));
  };
  const replace=(a,b)=>{requireOnce(a);source=source.replace(a,()=>b)};
  const entry='function nY(e,t,n){';
  const decision='return activeOrderEdit(e,t,n,Zg,ss);';
  const enabled='c={shown:a.visible&&(!l||e.statusId===8&&!Xa(e)&&!e.pod)';
  for(const marker of [entry,'function ss(e,t=Aa())','const c=nY(a,l,o);if(c.reason)return gg(c.reason);if(rY(l,a)!==r)',
    'if(_&&c.addressReason)return gg(c.addressReason)','Choose a mapped address in this fleet before changing an assigned stop.',
    'i=o("drv_sched_item_edt")&&e.fleetId===r&&!l','rX=e=>[1,2,3].includes(e.statusId)&&!e.pod&&!e.rescheduled&&!e.isGhost',
    'scheduleAppAck(t){this.cfg.appAckMode','function GIe(e,t,n,r,o)']) requireOnce(marker);
  if(source.includes('function activeOrderEdit(')){
    for(const marker of ['scheduleAppAck:ids=>this.scheduleAppAck(ids),',String(orderText),String(orderNotice),String(activeOrderEdit),String(refreshActiveRoute),decision,enabled,'refreshActiveRoute(B,K,H,Fn,$a,n1)','e.scheduleAppAck([l.runSheetId])'])requireOnce(marker);
    return source;
  }
  source=attachActiveAck(source);
  replace(entry,[orderText,orderNotice,heldReason,blocksDispatch,canCloseOrder,activeOrderEdit,refreshActiveRoute].map(String).join(';')+';'+entry+
    'if(heldReason(t.id))return{visible:t.fleetId===n.fleetId&&["admin","dispatcher"].includes(n.role),reason:heldReason(t.id),addressReason:""};'+
    'if(t.statusId===8||e.runSheets[t.runSheetId??-1]?.planStartTime)'+decision);
  replace('if(!l||!rX(l))return bl(', 'if(heldReason(t))return bl(heldReason(t));if(!l||!rX(l))return bl(');
  replace('done:(r,o)=>n("done",r,o),warn:', 'done:(r,o)=>orderNotice(n,location.pathname,kt.getState().storageWarning,r,o),warn:');
  const storage='Changes are available in this tab, but could not be saved in this browser. Keep this tab open.';
  replace('JSON.stringify(e.leaves))}catch{kt.setState({storageWarning:"'+storage+'"',
    'JSON.stringify(e.leaves))}catch{kt.setState({storageWarning:orderText("'+storage+'","變更只保留在這個分頁，無法儲存到瀏覽器。請先別關閉或重新載入分頁。")');
  replace('fn=dt=>{kt.setState({selectedKey:mi(dt)}),t("/run-management/order-management")}',
    'fn=dt=>{kt.setState({selectedKey:mi(dt)}),t(a("/run-management/order-management"))}');
  replace('status:Kg(e),tone:r,size:n,pulse:!1,"data-testid":t',
    'status:orderText(Kg(e),["","等待付款","未分配","等待取貨","前往物流中心","已到物流中心","前往客戶端","已到客戶物流中心","配送中","已取消","已送達","已簽收","已完成，有異常","已完成","已全部取消","已手動完成","等待確認刪除"][e]||Kg(e)),tone:r,size:n,pulse:!1,"data-testid":t');
  replace('"data-testid":"os-edit-order",children:"Edit Order"', '"data-testid":"os-edit-order",children:orderText("Edit Order","編輯訂單")');
  replace('const i=c===0?`Next stop locked · ETA ${r}. The driver is due now.`:`Next stop locked · ETA ${r}. The driver is less than 10 minutes away.`;',
    'const i=orderText(c===0?`Next stop locked · ETA ${r}. The driver is due now.`:`Next stop locked · ETA ${r}. The driver is less than 10 minutes away.`,`下一站已鎖定，預計 ${r} 抵達。${c===0?"司機即將抵達。":"司機將在 10 分鐘內抵達。"}`);');
  replace('return t.done(`Order ${l.id} saved · read back from the Order`)', 'return t.done(orderText(`Order ${l.id} saved · read back from the Order`,`訂單 ${l.id} 已儲存。`))');
  for(const [label,tw,tail] of [
    ['"Report Exception"','回報異常','i(dt.id)'],
    ['"View POD"','查看送達證明','tn(dt)'],
    ['L0','延後配送','Vn(dt)'],
    ['a1','設定配送日期','m0.getState().open([dt.id])'],
    ['"Complete Order Manually"','手動完成訂單','jt("finish",dt)'],
    ['ad(1)','移除訂單','jt("cancel",dt)']
  ]){
    replace('label:'+label+',onClick:()=>'+tail,'label:orderText('+label+',"'+tw+'"),onClick:()=>'+tail);
  }
  replace('children:"Save Changes"})]})}const Qje=', 'children:orderText("Save Changes","儲存變更")})]})}const Qje=');
  replace('onClick:e,"data-testid":`${r}-cancel`,children:"Cancel"', 'onClick:e,"data-testid":`${r}-cancel`,children:orderText("Cancel","取消")');
  replace('?"Keep Order":"Back",onClick:()=>ce(null)', '?orderText("Keep Order","保留訂單"):orderText("Back","返回"),onClick:()=>ce(null)');
  replace('==="cancel"?ad(1):"Complete Order",danger:', '==="cancel"?orderText(ad(1),"移除訂單"):orderText("Complete Order","完成訂單"),danger:');
  replace('?"Keep Order":"Keep Orders",onClick:t,testId:"set-date-keep"', '?orderText("Keep Order","保留訂單"):orderText("Keep Orders","保留訂單"),onClick:t,testId:"set-date-keep"');
  replace('label:a1,disabled:!v||!!_,onClick:k,testId:"set-date-save"', 'label:orderText(a1,"設定配送日期"),disabled:!v||!!_,onClick:k,testId:"set-date-save"');
  replace('label:"Confirm Submit",onClick:ce,testId:"re-confirm"', 'label:orderText("Confirm Submit","確認送出"),onClick:ce,testId:"re-confirm"');
  replace('label:"Confirm Submit",disabled:!a.length||!!ee||R||!!c', 'label:orderText("Confirm Submit","確認送出"),disabled:!a.length||!!ee||R||!!c');
  replace('Wn=dt=>[...dt.pod?', 'Wn=dt=>heldReason(dt.id)?[]:blocksDispatch(v,dt,ss)?(hn(dt)?[{key:"report",label:orderText("Report Exception","回報異常"),onClick:()=>i(dt.id)}]:[]):[...dt.pod?');
  replace('Jn=(dt,bn=!1)=>{const Dn=[];', 'Jn=(dt,bn=!1)=>{if(blocksDispatch(v,dt,ss))return [];const Dn=[];');
  replace('!Xa(dt)&&_("ord_comp_man")&&Dn.push','canCloseOrder(v,dt.id,y,_,"finish",ss)&&Dn.push');
  replace('!Xa(dt)&&dt.statusId!==16&&_("ord_canc")&&Dn.push','canCloseOrder(v,dt.id,y,_,"cancel",ss)&&Dn.push');
  replace('const{order:dt,kind:bn}=se,Dn=bn===',
    'const{order:dt,kind:bn}=se;if(!canCloseOrder(tr.getWorld(),dt.id,kt.getState().fleetId,kt.getState().can,bn,ss))return we({what:orderText("Order unchanged","訂單未變更"),why:orderText("The order or your access has changed.","訂單內容或你的權限已變更。"),next:orderText("Close and review the latest order.","請關閉視窗，再確認最新的訂單內容。")});const Dn=bn===');
  replace('if(Xa(ho))Dn[bn[Kr]]=', 'if(!canCloseOrder(tr.getWorld(),bn[Kr],kt.getState().fleetId,kt.getState().can,dt,ss))Dn[bn[Kr]]={outcome:"skipped",reason:"Order protected or action unavailable"};else if(Xa(ho))Dn[bn[Kr]]=');
  replace('children:"Delivered or completed: read only. The proof of delivery is below and the Order can’t be edited. Report Exception follows its own rules: a reportable status with items left to report."',
    'children:orderText("Closed order. Check Order Detail for any delivery proof. Completing an order manually does not create proof of delivery.","訂單已結案。如有送達證明，可在訂單明細中查看。手動完成訂單不會產生送達證明。")');
  replace('Fe(De)&&u.jsx(rn,', '!blocksDispatch(v,De,ss)&&Fe(De)&&u.jsx(rn,');
  replace('"data-testid":"os-open-om",children:"Open In Order Management"', '"data-testid":"os-open-om",children:_("ord_mgt_replace_ord")?(o==="zh-TW"?"到訂單管理改派司機":"Change Driver in Order Management"):(o==="zh-TW"?"在訂單管理中查看":"View in Order Management")');
  replace('selectedKeys:Z,onSelectChange:dt=>oe(dt.slice(0,d2))',
    'selectedKeys:Z,onSelectChange:dt=>oe(dt.filter(id=>!blocksDispatch(v,v.orders[id],ss)).slice(0,d2))');
  replace('c={shown:a.visible&&!l,reason:a.reason',enabled+',reason:a.reason');
  // Do not let an independently granted quantity editor side-step a blocked
  // active stop. Keep all original item restrictions, including before pickup.
  replace('v={shown:i,reason:rX(e)?','v={shown:i,reason:heldReason(e.id)?heldReason(e.id):t.runSheets[e.runSheetId??-1]?.planStartTime&&a.reason?a.reason:rX(e)?');
  replace('let X=ee;B.stops.forEach((A,z)=>{z&&(X+=H.legMinutes[z-1]+(B.stops[z-1].kind==="warehouse"?0:n1)),A.plannedArrival=$a(X)}),B.geometry=H.geometry,B.distanceKm=H.distanceKm,B.transitMinutes=X-ee',
    'if(B.planStartTime)refreshActiveRoute(B,K,H,Fn,$a,n1);else{let X=ee;B.stops.forEach((A,z)=>{z&&(X+=H.legMinutes[z-1]+(B.stops[z-1].kind==="warehouse"?0:n1)),A.plannedArrival=$a(X)}),B.geometry=H.geometry,B.distanceKm=H.distanceKm,B.transitMinutes=X-ee}');
  replace('B.revision+=1,B.changedBy=qa,B.changedAt=Ro}j.changedBy=qa',
    'if(B.planStartTime)B.appAck=e.cfg.appAckMode==="offline"||B.appAck==="offline"?"offline":"pending";B.revision+=1,B.changedBy=qa,B.changedAt=Ro}j.changedBy=qa');
  replace('for this order.`})}),{ok:!0}):{ok:!0}}const aY=',
    'for this order.`})}),a.runSheets[l.runSheetId??-1]?.planStartTime&&e.scheduleAppAck([l.runSheetId]),{ok:!0}):{ok:!0}}const aY=');
  return source;
}
