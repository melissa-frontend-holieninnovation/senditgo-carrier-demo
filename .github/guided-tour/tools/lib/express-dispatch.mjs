import {patchSplit,splitBridge} from './split-board.mjs';
import {patchReplan} from './replan-orders.mjs';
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
    code=code.replace(before,`title:"Replan Orders",line:"Move selected orders to another driver.",card:"Replan Orders didn't open.",body:"You can also change the driver in Order Management."`)
      .replaceAll('"Express Dispatch"','"Replan Orders"');
  }
  return driverWorkspace(code);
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
  source=source.replaceAll(title,'title:edText("Split orders across drivers","跨司機分派訂單")');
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
          },children:edText("Arrange handover","安排交接")})]}):n.id==="S0170029"&&s.startsWith("On hold.")?edText(s,"暫停配送，保留原司機。"):s})`);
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
  // Transfer eligibility still belongs to the native wizard. Choosing the
  // source filters the orders. Only an order checkbox opts an order in.
  once('import{aB as ae,','import{DriverContext,DriverModal,aB as ae,');
  once('const h=at(),','const dismiss=w.useContext(DriverContext),h=at(),');
  once('R(b=>n?[...new Set([...b,...S])]:b.filter(C=>!S.includes(C)))',
    'if(!n){R(b=>b.filter(C=>!S.includes(C)));N(b=>Object.fromEntries(Object.entries(b).filter(([id])=>!S.includes(id))))}');
  once('onChange:s=>R(u=>s?[...u,n.id]:u.filter(S=>S!==n.id))',
    'onChange:s=>{R(u=>s?[...u,n.id]:u.filter(S=>S!==n.id));N(u=>({...u,[n.id]:s&&F.length===1?F[0].uid:void 0}))}');
  once('onChange:u=>nt(e.uid,u)',
    'onChange:u=>{nt(e.uid,u);if(u&&!F.length)N(prev=>Object.fromEntries(K.map(id=>[id,e.uid])))}');
  once(section('n&&!s&&t.jsx(ve,{size:"small","data-testid":`ed-map-', 'n&&e.free&&!s&&t.jsx("div",'), '');
  once('I.moves.length||Object.keys(Z).some','K.length||Object.keys(Z).some');
  once('h("/run-management/order-management/?lang="+(tw?"zh-TW":"en"))',
    'if(dismiss)dismiss();else h("/run-management/order-management/?lang="+(tw?"zh-TW":"en"))');
  once('label:"Back",disabled:ce,onClick:()=>h("/run-management/run-sheets")',
    'label:edText("Close","關閉"),disabled:ce,onClick:()=>dismiss?dismiss():h("/run-management/run-sheets")');
  once('children:"Tick a driver on the left to see their Orders."',
    'children:edText("Choose a source driver to see their orders.","選擇原配送司機，查看可改派的訂單。")');
  once('t.jsx(ut,{inRow:!0,"aria-label":`Driver for ${n.id}`',
    'c.includes(n.id)&&F.length>0&&(F.length>1||!F.some(candidate=>candidate.uid===Oe(n.id)))&&t.jsx(ut,{inRow:!0,"aria-label":edText(`Driver for ${n.id}`,`${n.id} 的接手司機`)');
  once('placeholder:F.length?"Choose driver":"Tick a driver first"', 'placeholder:edText("Choose driver","選擇司機")');
  once('t.jsx(J,{tone:"warning",what:pe.join(" "),testId:"ed-warn"})',
    't.jsx("span",{role:"status","data-testid":"ed-warn",children:edText(pe.join(" "),I.unmapped.length?"請為所選訂單選擇接手司機。":"請選擇接手司機的班別。")})');
  once('"Tick a driver on the right to move Orders to."','"Choose a receiving driver."');
  once(section('Te.length>0&&t.jsxs(A,','Me.length>0&&t.jsxs(A,'),'');
  once('e.movable.length," can move",e.kept.length?` · ${e.kept.length} kept`:""',
    'e.movable.length,edText(" eligible"," 筆可改派"),e.kept.length?edText(` · ${e.kept.length} kept`,` · ${e.kept.length} 筆保留`):""');
  once('s?`Can’t take Orders: ${e.unavailable}`','s?edText(e.unavailable.startsWith("Already on")?"Already on the road":e.unavailable,({"Driver inactive":"已停用","On leave today":"今天休假","On leave on this date":"當日休假"})[e.unavailable]||(e.unavailable.startsWith("Already on")?"已出車":e.unavailable))');
  once(':"Free today"',':edText("Free today","今日空閒")');
  once('e.name," · Run Sheet ",e.runSheetId','e.name,edText(" · Run Sheet "," · 運送計劃 "),e.runSheetId');
  source=source.replaceAll('children:["Run Sheet ",e.runSheetId','children:[edText("Run Sheet ","運送計劃 "),e.runSheetId')
    .replaceAll('children:["· ",$e(n)]','children:["· ",edText($e(n),n.items.reduce((count,item)=>count+item.quantity,0)+" 件")]');
  source=source.replaceAll('B(e.existing.length)','edText(B(e.existing.length),e.existing.length+" 筆訂單")');
  once('"Already with ",e.name','edText("Already with ","已指派給 "),e.name');
  once('n.id," · ",$e(n)','n.id," · ",edText($e(n),n.items.reduce((count,item)=>count+item.quantity,0)+" 件")');
  once('"Nothing left that can move: "','edText("Nothing left that can move: ","沒有可改派的訂單 • ")');
  once('p.done(`${B(W.length)} moved`)','p.done(edText(`${B(W.length)} moved`,"已改派 "+W.length+" 筆訂單"))');
  once('label:"Operation date"','label:edText("Operation date","作業日期")');
  once('I.moves.length?`${B(I.moves.length)} to move`:"Nothing to move yet"',
    'edText(K.length+" selected","已選 "+K.length+" 筆")');
  const shell=section('dt=U?r.orders[U]:void 0;return t.jsxs(Ee,','t.jsx(ft,{noChips');
  once(shell,`dt=U?r.orders[U]:void 0;return t.jsx(DriverModal,{
    open:true,title:edText("Split orders across drivers","跨司機分派訂單"),"data-testid":"ed-driver-dialog",
    width:1060,centered:true,footer:null,closable:false,keyboard:!ce,maskClosable:false,
    afterOpenChange:open=>{if(open&&!document.querySelector('[data-senditgo-tour-root]'))document.querySelector('[data-testid="ed-cancel"]')?.focus({preventScroll:true})},
    onCancel:()=>{if(!X.current)(dismiss?dismiss():h("/run-management/run-sheets"))},
    children:t.jsxs("section",{"data-testid":"page-express-dispatch",children:[`);
  once(']})}export{Ct as ExpressDispatchPage}',']})})}export{Ct as ExpressDispatchPage}');
  once('box-shadow: ${$("shadow-card")};','border: 1px solid ${$("color-border-subtle")};');
  patchSplit(once);
  return verify(source.replaceAll(',P("pick")',''));
}

// The old guide and bookmarks still resolve. The dialog mounts inside OM
// so dismissing it never recreates the map, route or staged results.
function driverWorkspace(code) {
  if (code.includes('om-change-driver')) return code;
  const once=(before,after)=>{
    if (code.split(before).length!==2) throw Error('Driver dialog anchor drift '+before);
    code=code.replace(before,()=>after);
  };
  once('function Uje(){', `${splitBridge()}
    const DriverContext=m.createContext(null);
    export {DriverContext,Xh as DriverModal};
    function LegacyDriverEntry(){
      const access=kt(state=>state.can);kt(state=>state.role);
      return access("ord_mgt_ls")&&access("drv_sched_chg")
        ?u.jsx(Uje,{legacyDriver:true}):ZNe
    }
    function Uje({legacyDriver=false}={}){
      const [driverOpen,setDriverOpen]=m.useState(legacyDriver);
      const driverButton=m.useRef(null),routePicker=m.useRef(null);
      const [seed,setSeed]=m.useState(null);
      const [splitOrders,setSplitOrders]=m.useState(legacyDriver&&new URLSearchParams(location.search).get("tour")==="express-dispatch");
      const closeDriver=()=>{
        setDriverOpen(false);setSplitOrders(false);setSeed(null);
        if(legacyDriver){
          const params=new URLSearchParams(location.search);
          params.delete("tour");
          p("/run-management/order-management/?"+params,{replace:true});
        }
        requestAnimationFrame(()=>driverButton.current?.focus({preventScroll:true}))
      };`);
  once('path:"express-dispatch",element:ZNe','path:"express-dispatch",element:u.jsx(LegacyDriverEntry,{})');
  once('title:"Pick a Run Sheet",body:"Choose a driver on the left to see their stops and orders here."',
       'title:orderText("Pick a Run Sheet","選擇運送計劃"),body:orderText("Choose a driver to see their stops and orders.","選擇司機即可查看站點及訂單。")');
  once('Ze?u.jsx(w6e,{rows:Yt,onSelect:bn})','Ze&&!Ws?u.jsx(w6e,{rows:Yt,onSelect:bn})');
  once('Ze&&u.jsx(rMe,{items:',`Ze&&ye.can("drv_sched_chg")&&u.jsx(rn,{
      ref:driverButton,"data-testid":"om-change-driver","aria-haspopup":"dialog",
      disabled:!!Pe||!!Ne||!!A||U||we||ge.busy||Q.blocked,onClick:()=>setDriverOpen(true),
      children:orderText("Replan Orders","重新規劃訂單")}),
    Ze&&u.jsx(rMe,{items:`);
  once('return u.jsxs(Mje,{"data-testid":"page-order-management","data-mode":C,"data-view":k,children:[',
    `return u.jsxs(Mje,{"data-testid":"page-order-management","data-mode":C,"data-view":k,children:[
      driverOpen&&ye.can("drv_sched_chg")&&(splitOrders||!ye.can("ord_mgt_replace_ord")||C!=="direct"
        ?u.jsx(DriverContext.Provider,{value:{close:closeDriver,source:seed?.source,ids:seed?.ids,map:k==="map",picker:routePicker,
           access:{gaps:wx,stops:Zw,lock:ss,blocked:zg,conflict:ge.queue.conflict},record:ge.queue.recordSplit},children:ZNe})
        :u.jsx(ReplanOrders,{m,u,Modal:Xh,Dock:R8e,world:v,rows:$0(v,_),selected:T,placement:ge,
           close:closeDriver,split:(source,ids)=>{setSeed({source:source?.slice(5),ids});ge.cancel();setSplitOrders(true)},label:ls,say:orderText,
           check:(id,key)=>FS(v,id,_,key,Zg(v,id),true)})),`);
  once('onChange:We=>Ze&&Pe?R(We):dt(()=>R(We))',
    'onChange:We=>Ze&&Pe?R(We):dt(()=>{if(Ze&&We==="list"&&!T)Ee("left",false);R(We)})');
  once('ho=We=>{if(se(!1),We.kind===','ho=We=>{if(routePicker.current)return routePicker.current(We.routeKey);if(se(!1),We.kind===');
  once('bn=We=>dt(()=>{O(We),','bn=We=>routePicker.current?routePicker.current(We):dt(()=>{O(We),');
  once('onDriverClick:We=>T!==We.routeKey&&bn(We.routeKey)','onDriverClick:We=>(routePicker.current||T!==We.routeKey)&&bn(We.routeKey)');
  patchReplan(once,code.includes("om-stage"));
  const dock='we?u.jsx(R8e,{p:ge}):C==="direct"&&ge.queue.review';
  if(code.includes('om-stage')&&code.split(dock).length!==3)throw Error('Check placement dock ownership');
  return code.replaceAll(dock,'driverOpen?null:'+dock);
}
