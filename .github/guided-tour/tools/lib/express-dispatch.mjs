// A scanned order keeps its original warehouse record. Leave it out of
// batch transfer and send the dispatcher to the native per-order controls.
export function canArrangeHandover(order, reason, sheet, can) {
  return order.id==='S0170025' && order.statusId===3 && order.runSheetId===sheet &&
    sheet===48214 && reason.startsWith('Scanned at the Warehouse.') &&
    can('drv_sched_chg') && can('ord_mgt_ls') && can('ord_mgt_replace_ord');
}

export function patchDriverName(code) {
  if (code.includes('Express Dispatch')) {
    const before=`title:"Express Dispatch",line:"Send one urgent Order straight to a driver.",card:"Express Dispatch didn't open.",body:"An urgent Order can also be assigned in Order Management."`;
    if (!code.includes(before) || code.split('Express Dispatch').length!==5)
      throw Error('Check Change Driver navigation labels');
    code=code.replace(before,`title:"Change Driver",line:"Move selected orders to another driver.",card:"Change Driver didn't open.",body:"You can also change the driver in Order Management."`)
      .replaceAll('"Express Dispatch"','"Change Driver"');
  }
  return code;
}

// Adapt the pinned Pages chunk. Keep the native transfer, refusal, partial
// result and reconciliation paths. Only an explicit button can call Ne.
export function patchExpressDispatch(source) {
  const verify = code => {
    for (const guard of ['ed-move','ed-scope-','ed-failed','ed-unknown','ed-check-status','ed-handover-',
      'if(ie(f,l)!==L.current[f.orderId])','confirmLinkedChanges','getAvailableShifts','ed-single-step']) {
      if (!code.includes(guard)) throw Error('Express Dispatch missing '+guard);
    }
    if (/ed-review|ed-summary|Review Moves|P\("review"\)/.test(code)) throw Error('Unexpected review step');
    return code;
  };
  if (source.includes('ed-single-step')) return verify(source);
  function once(from, to) {
    if (source.split(from).length!==2) throw Error('Express Dispatch source drift '+from.slice(0,40));
    source=source.replace(from,()=>to);
  }
  function section(start, end) {
    const a=source.indexOf(start), b=source.indexOf(end,a+1);
    if (a<0 || b<=a) throw Error('Express Dispatch section drift '+start);
    return source.slice(a,b);
  }
  const title='title:"Express Dispatch"';
  if (source.split(title).length!==3) throw Error('Check Change Driver titles');
  source=source.replaceAll(title,'title:edText("Change Driver","改派司機")');
  once('function Ct(){',canArrangeHandover.toString()+
    ';function Ct(){const tw=(new URLSearchParams(location.search).get("lang")||document.documentElement.lang).startsWith("zh"),edText=(en,zh)=>tw?zh:en;');
  once('title:"Express Dispatch isn’t open to your role"','title:edText("Change Driver isn’t open to your role","你的角色無法改派司機")');
  once('body:"Ask an admin for Change Driver."','body:edText("Ask an admin for Change Driver.","請向管理員申請改派司機權限。")');
  once(section('description:`Move whole Orders','}),V==="pick"'),
    'description:edText("Move selected orders to another driver.","將選取的訂單改派給其他司機。")');
  for (const [en,zh] of [['From Drivers','原配送司機'],['To Drivers','接手司機'],['Orders to Move','要改派的訂單']]) {
    const heading=source.match(new RegExp('children:"'+en+'"','i'));
    if(!heading) throw Error('Check driver heading '+en);
    once(heading[0],'children:edText("'+en+'","'+zh+'")');
  }
  once('children:"Assign selected Orders"','children:edText("Choose driver","選擇司機")');
  once('t.jsx("span",{className:"ed-why",children:s})',
    `t.jsx("span",{className:"ed-why",children:canArrangeHandover(n,s,e.runSheetId,v)?
      t.jsxs(t.Fragment,{children:[edText("Scanned at warehouse. ","已在倉庫掃描。"),
        t.jsx(ve,{size:"small","data-testid":"ed-handover-"+n.id,
          disabled:ce||!!G,onClick:()=>{
            const state=M.getState();
            if(X.current||state.unconfirmed||state.world!==r||state.fleetId!==m||
              !canArrangeHandover(n,s,e.runSheetId,state.can))return;
            if(I.moves.length||Object.keys(Z).some(key=>K.includes(key)&&Z[key])){
              O(edText("Finish or clear the selected moves first.","請先完成或清除已選取的改派項目。"));return
            }
            M.setState({omView:"list",selectedKey:"plan-"+e.runSheetId});
            h("/run-management/order-management/?lang="+(tw?"zh-TW":"en"))
          },children:edText("Arrange handover","安排交接")})]}):s})`);
  once('[V,P]=w.useState("pick"),','');
  once('V==="pick"&&t.jsx(ft,','t.jsx(ft,');
  once('"data-step":V','"data-step":"pick","data-ed-single-step":true');
  once('ed-review-error','ed-move-error');
  // Snapshot only deliberate input changes. Background refreshes must never
  // silently rebase a pending transfer. Recheck again at confirmation.
  once('re=V==="review"&&Object.entries(L.current).some','re=()=>Object.entries(L.current).some');
  once(';if(!v("drv_sched_chg"))return t.jsxs(Ee',
    ';w.useLayoutEffect(Xe,[i,x,c,Z,E,y]);if(!v("drv_sched_chg"))return t.jsxs(Ee');
  once('if(X.current||!ne||re||G||!v("drv_sched_chg"))return;',
    'if(X.current||!ne||G||!v("drv_sched_chg"))return;if(re()){O("An Order or Run Sheet changed. Select the order again. Nothing was moved.");return}');
  const board=section('t.jsxs(It,{children:[st,it,rt]})','t.jsx(_e,{testId:"ed-footer"');
  const error=section('U&&t.jsx(J,{testId:"ed-failed"', 'se.length<=1&&');
  const sets=section('se.length>1&&t.jsxs(t.Fragment', 't.jsx(A,{children:"Whole Orders move.');
  const footer=section('t.jsx(_e,{testId:"ed-footer"','{key:"review",label:"Review Moves"');
  const move=section('{key:"move",label:"Move Orders"',']})]})]})]})}export');
  once(section('V==="pick"?t.jsxs(t.Fragment',']})]})]})]})}export'),
    't.jsxs(t.Fragment,{children:['+board+error+
    'se.length>1&&t.jsx(Ot,{"data-testid":"ed-sets",style:{flex:"0 1 auto",maxHeight:"40%",overflowY:"auto"},children:'+
    sets.slice(0,-1).replace('ce||re||!!G','ce||!ne||!!G')+'}),'+
    footer.replace('onClick:()=>h(', 'disabled:ce,onClick:()=>h(')+
    move.replace('!ne||re||!!G','!ne||!!G').replace('label:"Move Orders"',
      'label:edText(I.moves.length===1?"Move Order":"Move Orders","確認改派")'));
  once('de?Y(de):(P("pick"),O(null))','de?Y(de):O(null)');
  if (source.split(',P("pick")').length!==5) throw Error('Express Dispatch reset drift');
  once('t.jsxs(It,{children:[st,it,rt]})','t.jsxs(It,{inert:ce?"":void 0,children:[st,it,rt]})');
  return verify(source.replaceAll(',P("pick")',''));
}
