// Carrier simulation only. Use the same clock, blocks and stop data as placement.
export function sourceIssue(sheet,order,active,valid,protectedStop,say) {
  if(!sheet||sheet.isDeleted||sheet.planEndTime||order.pod||order.rescheduled||
      !(order.statusId===3||(active&&order.statusId===8)))
    return say('Unavailable','無法改派');
  const stop=sheet.stops.find(s=>s.kind==='delivery'&&s.orderIds.includes(order.id));
  if(!stop||stop.actualArrival)return say('Stop reached','已抵達');
  if(!active)return '';
  const eta=stop.liveEta||stop.driverEta||stop.plannedArrival;
  if(!valid(eta))return say('ETA unavailable','缺少預計抵達時間');
  return protectedStop({...sheet,stops:[sheet.stops[0],stop]})
    ?say('Locked · due in under 10 min','已鎖定 · 不到 10 分鐘即抵達'):'';
}

// All selection, route comparisons, validation, drafts and writes belong to OM.
function ReplanOrders({m,u,Modal,Dock,world,rows,selected,placement:p,close,split,label,check,say}) {
  const sources=rows.filter(r=>r.runSheet&&['scheduled','in_progress'].includes(r.status));
  const [key,setKey]=m.useState(sources.find(r=>r.key===selected)?.key||'');
  const row=sources.find(r=>r.key===key);
  const orders=row?row.runSheet.stops.filter(s=>s.kind==='delivery').flatMap(stop=>
    stop.orderIds.map(id=>({id,stop,order:world.orders[id]}))):[];
  const ids=p.draft?.ids||[];
  function leave(){if(!p.busy){p.cancel();close()}}
  function toggle(id){
    const next=ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];
    if(!next.length)p.cancel();
    else p.begin(next,key,undefined,true);
  }
  const name=r=>label(r.driver.name)+' · '+r.runSheet.id+' · '+
    (r.status==='in_progress'?say('On route','配送中'):say('Scheduled','已排程'));
  const first=m.useRef(null);
  const submitted=m.useRef(false);
  m.useEffect(()=>{
    if(submitted.current&&!p.draft&&!p.busy)close();
    if(!p.busy)submitted.current=false;
  },[p.draft,p.busy]);
  const dock={...p,cancel:leave,modal:true,
    apply:()=>{submitted.current=true;return p.apply()},
    queue:{...p.queue,stage:(...args)=>{submitted.current=true;p.queue.stage(...args)}}};
  return u.jsx(Modal,{open:true,width:1000,centered:true,keyboard:!p.busy,maskClosable:false,
    closable:!p.busy,onCancel:leave,footer:null,title:say('Replan Orders','重新規劃訂單'),
    'data-testid':'om-replan-dialog',afterOpenChange:open=>{if(open)first.current?.focus()},
    children:u.jsxs('div',{className:'om-replan-grid',children:[
      u.jsxs('section',{className:'om-replan-orders',children:[
        u.jsxs('label',{className:'om-placement-field',children:[
          say('From driver','原司機'),u.jsxs('select',{ref:first,'data-testid':'om-source-run',
            value:key,disabled:p.busy,onChange:e=>{p.cancel();setKey(e.target.value)},children:[
              u.jsx('option',{value:'',disabled:true,children:say('Choose a run','選擇運送計劃')}),
              sources.map(r=>u.jsx('option',{value:r.key,children:name(r)},r.key))
            ]})]}),
        row&&u.jsx('strong',{'aria-live':'polite',children:say('Selected orders · ','已選訂單 · ')+ids.length}),
        row&&u.jsx('div',{className:'om-replan-scroll',children:orders.map(({id,stop,order})=>{
          const issue=check(id,key);
          const checked=ids.includes(id);
          const eta=stop.liveEta||stop.driverEta||stop.plannedArrival;
          const reason=stop.actualArrival?say('Stop reached','已抵達'):issue;
          return u.jsxs('label',{'data-testid':'replan-'+id,children:[
            u.jsx('input',{type:'checkbox',checked,disabled:p.busy||(!checked&&!!issue),onChange:()=>toggle(id)}),
            u.jsxs('div',{children:[u.jsx('strong',{children:id}),
              eta&&!stop.actualArrival?' · '+eta:null,
              u.jsx('div',{children:order?.address||stop.address}),
              reason&&u.jsx('small',{children:reason})]})]},id)
        })}),
        !p.draft?.to&&split&&u.jsx('button',{className:'om-placement-link','data-testid':'om-split-orders',disabled:p.busy,onClick:()=>split(key,ids),
          children:say('Split orders across drivers','跨司機分派訂單')})
      ]}),
      p.draft?u.jsx(Dock,{p:dock}):
        u.jsxs('section',{className:'om-replan-empty',children:[
          u.jsx('strong',{children:say('To driver','接手司機')}),
          u.jsx('p',{children:say('Select orders to see available drivers, including drivers on route.','勾選訂單後即可查看可接手的司機，包括配送中的司機。')})
        ]})
    ]})})
}

export function patchReplan(once,hasDock) {
  once('function Gq(e){var t;return e.isGhost','function Gq(e,active=false){var t;return e.isGhost');
  once('e.statusId>=4&&e.statusId<=8?"The parcels are already in driver custody."',
       'e.statusId>=4&&e.statusId<=8&&!(active&&e.statusId===8)?"The parcels are already in driver custody."');
  once('function FS(e,t,n,r,o=!1){',sourceIssue.toString()+';function FS(e,t,n,r,o=!1,replan=false){');
  once('const l=Gq(a);if(l)return l;',`const source=r&&e.runSheets[Rr(r)],moving=source&&Sl(source)==="in_progress";
    if(replan){
      const issue=sourceIssue(source,a,moving,Gf,ss,orderText);
      if(issue)return issue;
    }
    const l=Gq(a,replan&&moving);if(l)return l;`);
  once('FS(e,o,n,t.from,r&&Zg(e,o))','FS(e,o,n,t.from,r&&Zg(e,o),t.replan)');
  once('const _=(q,G,Y)=>{if(!q.length||p.current)return;','const _=(q,G,Y,replan=false)=>{if(!q.length||p.current)return;');
  once('o({ids:[...new Set(q)],from:G,sourceRevision:', 'o({ids:[...new Set(q)],from:G,replan,scanned:replan&&!!U&&Sl(U)==="in_progress",sourceRevision:');
  if(hasDock)once('let a=say("Choose a route on the map","選擇接手的路線")','let a=e.modal?say("Choose a receiving driver","選擇接手司機"):say("Choose a route on the map","選擇接手的路線")');
  once('function Uje({legacyDriver=false}={}){',ReplanOrders.toString()+';function Uje({legacyDriver=false}={}){');
}
