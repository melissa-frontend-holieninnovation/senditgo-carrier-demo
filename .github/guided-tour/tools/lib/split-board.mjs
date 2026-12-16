// The split board loads in a separate Pages chunk. Keep the route rules in OM.
function splitSource(world,order,run,confirming) {
  return FS(world,order.id,run.fleetId,'plan-'+run.id,!confirming&&Zg(world,order.id),true);
}

export function splitChanges(world,changes,mode,can,access) {
  const {gaps,stops,lock,blocked,conflict}=access;
  const receivers=new Map();
  for(const change of changes){
    if(conflict(change))throw Error('draft');
    if(!receivers.has(change.toKey))receivers.set(change.toKey,[]);
    receivers.get(change.toKey).push(...change.orderIds.map(id=>world.orders[id]));
  }
  return changes.map(change=>{
    const {fromKey,toKey}=change;
    const run=world.runSheets[toKey.slice(5)];
    const orders=receivers.get(toKey);
    const moving=run?.planStartTime;
    const proposal={...change,route:{[fromKey]:mode,[toKey]:mode}};
    if(run){
      const options=gaps(stops(world,toKey),orders,lock(run)?.stopId);
      if(!options.length||run.planEndTime||run.isDeleted)throw Error('position');
      // Use one legal insertion per receiver, including linked sources.
      proposal.insertion=options.at(-1);
      if(moving && orders.some(o=>!o?.coordinate))throw Error('position');
    }
    if(blocked(world,proposal,can).blockers.length)throw Error('blocked');
    return proposal;
  });
}

export function splitPolicy(moves,world,choices) {
  return moves.filter(({orderId})=>world.runSheets[world.orders[orderId]?.runSheetId]?.planStartTime)
    .map(({orderId,to})=>({orderId,to,again:choices[orderId]?.to===to?choices[orderId].again:undefined}));
}

export function patchSplit(once) {
  once('import{DriverContext,DriverModal,','import{DriverContext,DriverModal,splitSource,splitChanges,');
  // Native confirmation rejects foreign groups before validating its own simulation.
  once('function qe(h,d,p,r){','function qe(h,d,p,r,confirming=false){');
  once('if(!j||!T||!q||qe(l,j,T,q))','if(!j||!T||!q||qe(l,j,T,q,true))');
  once('if(p.planStartTime||r.actualArrival||d.statusId===8)return"On the road.";',
    'if(p.planStartTime)return splitSource(h,d,p,confirming);if(r.actualArrival||d.statusId===8)return"On the road.";');
  once('c!=null&&c.planStartTime?"Already on the road. Choose a driver who has not departed.":void 0','void 0');
  once('existing:Z,free:!c','existing:Z,onRoad:!!c?.planStartTime,free:!c');
  once('const dismiss=w.useContext(DriverContext),h=at(),',
    'const board=w.useContext(DriverContext),dismiss=board?.close,h=at(),');
  once('function Ct(){',splitPolicy.toString()+';function Ct(){');
  once('const[i,o]=w.useState([]),[x,a]=w.useState([]),[c,R]=w.useState([])',
    `const [mapHint,setMapHint]=w.useState(""),[scan,setScan]=w.useState({}),[keep,setKeep]=w.useState(true),
    [picking,setPicking]=w.useState(null),
    [i,o]=w.useState(board?.source?[board.source]:[]),[x,a]=w.useState([]),[c,R]=w.useState(board?.ids||[])`);
  once('I=jt(K,Ve,ue,E),ne=I.moves.length>0',
    `I=jt(K,Ve,ue,E),policy=splitPolicy(I.moves,r,scan),
    waiting=policy.some(item=>typeof item.again!=="boolean"),
    ne=!waiting&&K.length===c.length&&I.moves.length>0`);
  once('w.useLayoutEffect(Xe,[i,x,c,Z,E,y]);',
    `w.useLayoutEffect(Xe,[i,x,c,Z,E,y]);
    w.useLayoutEffect(()=>{
      if(!picking||!board)return;
      const handle=key=>{
        if(ce||X.current)return;
        const id=Number(key?.replace("plan-",""));
        setMapHint(edText("Choose another route","請選擇其他路線"));
        if(picking==="from"){
          const run=k.find(item=>item.runSheetId===id);
          if(!run||x.includes(run.uid))return;
          if(!i.includes(String(id)))tt(String(id),true);
        }else{
          const run=he.find(item=>item.runSheetId===id&&!item.unavailable);
          if(!run)return;
          if(!x.includes(run.uid))chooseReceiver(run.uid,true);
        }
        setPicking(null)
      };
      const escape=event=>{if(event.key==="Escape")setPicking(null)};
      board.picker.current=handle;
      window.addEventListener("keydown",escape);
      return ()=>{board.picker.current=null;window.removeEventListener("keydown",escape)}
    },[board,picking,k,he,i,x,c,ce]);`);
  once('const tt=(e,n)=>{',`const chooseReceiver=(uid,chosen)=>{
    nt(uid,chosen);
    if(chosen&&!F.length)N(prev=>({...prev,...Object.fromEntries(K.map(id=>[id,uid]))}));
    if(!chosen)setScan(prev=>Object.fromEntries(Object.entries(prev).filter(([,s])=>s.to!==uid)));
  },tt=(e,n)=>{`);
  once('onChange:u=>{nt(e.uid,u);if(u&&!F.length)N(prev=>Object.fromEntries(K.map(id=>[id,e.uid])))}','onChange:u=>chooseReceiver(e.uid,u)');
  once('checked:n,onChange:s=>tt(String(e.runSheetId),s)','checked:n,disabled:x.includes(e.uid),onChange:s=>tt(String(e.runSheetId),s)');
  once('if(!n){R(b=>b.filter','if(!n){setScan(prev=>Object.fromEntries(Object.entries(prev).filter(([id])=>!S.includes(id))));R(b=>b.filter');
  once('onChange:s=>{R(u=>s?', 'onChange:s=>{setScan(prev=>({...prev,[n.id]:undefined}));R(u=>s?');
  once('onChange:s=>N(u=>({...u,[n.id]:s}))','onChange:s=>{setScan(prev=>({...prev,[n.id]:undefined}));N(u=>({...u,[n.id]:s}))}');
  once('et(),Qe(e.format','et(),setScan({}),setKeep(true),Qe(e.format');
  once('Ce=k.filter(e=>e.movable.length>0||i.includes(String(e.runSheetId)))','Ce=k.filter(e=>e.onRoad||e.movable.length>0||i.includes(String(e.runSheetId)))');
  once('Te=k.filter(e=>e.movable.length===0&&!i.includes(String(e.runSheetId))&&e.onRoad),','');
  once('why:`${R} Stays with ${St(r.name)}.`','why:m.planStartTime?R:`${R} Stays with ${St(r.name)}.`');
  once('e.movable.length,edText(" eligible"', 'e.onRoad&&edText("On route · ","配送中 · "),e.movable.length,edText(" eligible"');
  once('s?edText(e.unavailable.startsWith("Already on")?"Already on the road":e.unavailable,',
    's?edText(e.unavailable,');
  once('||(e.unavailable.startsWith("Already on")?"已出車":e.unavailable)','||e.unavailable');
  once('children:[edText("Run Sheet ","運送計劃 "),e.runSheetId]',
    'children:[e.onRoad&&edText("On route · ","配送中 · "),edText("Run Sheet ","運送計劃 "),e.runSheetId]');
  once('options:F.map(s=>({value:s.uid,label:s.name}))})]},n.id)',
    `options:F.map(s=>({value:s.uid,label:s.name}))}),
    c.includes(n.id)&&e.onRoad&&ue.has(Z[n.id])&&t.jsxs("fieldset",{className:"ed-scan","data-testid":"ed-scan-"+n.id,children:[
      t.jsx("legend",{children:edText("Scan at handover","交接掃描")}),
      [true,false].map(again=>t.jsxs("label",{children:[
        t.jsx("input",{type:"radio",name:"scan-"+n.id,checked:scan[n.id]?.to===Z[n.id]&&scan[n.id]?.again===again,
          onChange:()=>setScan(prev=>({...prev,[n.id]:{to:Z[n.id],again}}))}),
        again?edText("Scan again","重新掃描"):edText("No new scan required","不需重新掃描")
      ]},String(again))) ]})
    ]},n.id)`);
  once('Ze.current=z;const oe=await M.getState().confirmLinkedChanges([...me.values()],',
    `const prepare=world=>splitChanges(world,[...me.values()],keep?"legs":"replan",M.getState().can,board.access);
    let changes;
    try{changes=prepare(b.world)}catch{
      O(edText("Check the routes and saved drafts. Nothing moved.","請檢查路線及已儲存的草稿，訂單尚未移動。"));return
    }
    Ze.current=z;const oe=await M.getState().confirmLinkedChanges(changes,`);
  once('for(const f of z){if(ie(f,l)',`try{
      if(JSON.stringify(prepare(l))!==JSON.stringify(changes))throw Error();
    }catch{return edText("Route changed. Check the stops again.","路線已變更，請重新確認站點。")}
    for(const f of z){if(ie(f,l)`);
  once('W.length&&p.done(',`board.record(W,fe,policy,keep);W.length&&p.done(`);
  once('return t.jsx(DriverModal,{',`if(picking&&board?.map)return t.jsxs("section",{className:"ed-route-picker","data-testid":"ed-route-picker",children:[
    t.jsx("strong",{role:"status",children:mapHint?mapHint:picking==="from"?edText("Select the sending route","請選擇原配送路線"):edText("Select the receiving route","請選擇接手路線")}),
    t.jsx(ve,{onClick:()=>setPicking(null),children:edText("Back to orders","返回訂單")})]});
    return t.jsx(DriverModal,{`);
  for(const side of ['from','to']){
    const text=side==='from'?'edText("From Drivers","原配送司機")':'edText("To Drivers","接手司機")';
    once('children:'+text,`children:[${text},board?.map&&y===ae&&t.jsx("button",{type:"button",className:"om-placement-link","data-testid":"ed-pick-${side}-map",disabled:ce,onClick:()=>{setMapHint("");setPicking("${side}")},children:edText("Pick on map","從地圖選擇")})]`);
  }
  once('t.jsx(_e,{testId:"ed-footer"',`K.length>0&&t.jsxs("div",{className:"ed-policy",children:[
    t.jsxs("label",{children:[t.jsx("input",{type:"checkbox","data-testid":"ed-keep-stops",checked:keep,disabled:ce,onChange:e=>setKeep(e.target.checked)}),
      edText("Keep current stop order","保留目前站點順序")]}),
    t.jsx("span",{role:"status",children:!keep?edText("Replan remaining stops","重新規劃剩餘站點"):waiting?edText("Choose a scan option","請選擇交接掃描方式"):
      policy.length||I.moves.some(item=>ue.get(item.to)?.onRoad)?edText("Handover required","需交接"):null})
  ]}),t.jsx(_e,{testId:"ed-footer"`);
}

export function splitBridge(){
  return splitSource.toString()+';'+splitChanges.toString()+';export {splitSource,splitChanges};';
}
